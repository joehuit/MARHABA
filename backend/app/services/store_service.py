from datetime import datetime, timezone
import re
from typing import Optional
import uuid
from sqlalchemy.orm import Session

from app.core.config import RESERVED_STORE_SLUGS, get_settings
from app.core.database import apply_rls_context
from app.core.exceptions import AppError
from app.models import SlugTombstone, Store
from app.schemas.merchant import StoreResponse, StoreUpdateRequest
from app.services.audit_service import write_audit_log


SLUG_PATTERN = re.compile(r"^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$")


def validate_store_slug(raw_slug: str) -> str:
    slug = raw_slug.strip().lower()
    if not SLUG_PATTERN.match(slug) or "--" in slug:
        raise AppError(
            "INVALID_STORE_SLUG",
            "Store slug must be 3-63 lowercase alphanumeric characters or single hyphens.",
            status_code=422,
        )
    if slug in RESERVED_STORE_SLUGS:
        raise AppError(
            "RESERVED_STORE_SLUG",
            f"The subdomain '{slug}' is reserved by the platform.",
            status_code=409,
        )
    return slug


def to_store_response(store: Store) -> StoreResponse:
    return StoreResponse(
        id=store.id,
        merchant_id=store.merchant_id,
        slug=store.slug,
        subdomain=store.subdomain,
        local_url=f"http://{store.slug}.localhost:3000",
        display_name=store.display_name,
        tagline=store.tagline,
        country_code=store.country_code,
        currency_code=store.currency_code,
        default_language=store.default_language,
        default_locale=store.default_locale,
        timezone=store.timezone,
        pricing_mode=store.pricing_mode,
        tax_mode=store.tax_mode,
        logo_storage_key=store.logo_storage_key,
        primary_color=store.primary_color,
        accent_color=store.accent_color,
        contact_email=store.contact_email,
        contact_phone=store.contact_phone,
        contact_address=store.contact_address,
        policies_json=store.policies_json or {},
        stale_warning_minutes=store.stale_warning_minutes,
        auto_pause_checkout_minutes=store.auto_pause_checkout_minutes,
        last_pos_sync_at=store.last_pos_sync_at,
        status=store.status,
        is_public=store.is_public,
        created_at=store.created_at,
    )


def provision_store(
    db: Session,
    *,
    merchant_id: uuid.UUID,
    slug: str,
    display_name: str,
    actor_user_id: uuid.UUID,
    ip_address: str,
    request_id: str,
    tagline: Optional[str] = None,
    pricing_mode: str = "BRUTTO",
    tax_mode: str = "STANDARD",
    primary_color: str = "#234292",
    accent_color: str = "#38CAC8",
    contact_email: Optional[str] = None,
    contact_phone: Optional[str] = None,
    contact_address: Optional[str] = None,
    is_public: bool = True,
) -> Store:
    settings = get_settings()
    clean_slug = validate_store_slug(slug)
    now = datetime.now(timezone.utc)

    # Check active slug tombstones (subdomain takeover protection — OQ-07)
    tomb = db.query(SlugTombstone).filter(SlugTombstone.slug == clean_slug).first()
    if tomb is not None:
        locked_until = tomb.locked_until
        if locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        if locked_until > now:
            raise AppError(
                "SLUG_IN_COOLDOWN",
                "This subdomain is currently locked and cannot be registered.",
                status_code=409,
            )

    # Global uniqueness check across all tenants (platform-level check)
    apply_rls_context(db, is_platform_admin=True)
    existing = db.query(Store).filter(Store.slug == clean_slug).first()
    apply_rls_context(db, merchant_id=merchant_id, is_platform_admin=False)
    if existing is not None:
        raise AppError("SLUG_UNAVAILABLE", f"Subdomain '{clean_slug}' is already taken.", status_code=409)

    default_policies = {
        "impressum": "Platzhalter — Rechtliche Prüfung vor dem kommerziellen Start erforderlich.",
        "datenschutz": "Platzhalter — DSGVO-Datenschutzerklärung vor dem Start rechtlich prüfen lassen.",
        "widerruf": "Platzhalter — Widerrufsbelehrung vor dem Start rechtlich prüfen lassen.",
        "agb": "Platzhalter — Allgemeine Geschäftsbedingungen vor dem Start rechtlich prüfen lassen.",
    }

    store = Store(
        merchant_id=merchant_id,
        slug=clean_slug,
        subdomain=f"{clean_slug}.{settings.platform_base_domain}",
        display_name=display_name.strip(),
        tagline=tagline,
        country_code=settings.wave1_country_code,
        currency_code=settings.wave1_currency_code,
        default_language=settings.wave1_default_language,
        default_locale=settings.wave1_default_locale,
        timezone=settings.wave1_timezone,
        pricing_mode=pricing_mode,
        tax_mode=tax_mode,
        primary_color=primary_color,
        accent_color=accent_color,
        contact_email=contact_email,
        contact_phone=contact_phone,
        contact_address=contact_address,
        policies_json=default_policies,
        status="ACTIVE",
        is_public=is_public,
    )
    db.add(store)
    db.flush()

    write_audit_log(
        db,
        action="STORE_PROVISIONED",
        entity_type="store",
        entity_id=str(store.id),
        merchant_id=merchant_id,
        actor_user_id=actor_user_id,
        details={"slug": clean_slug, "subdomain": store.subdomain},
        ip_address=ip_address,
        request_id=request_id,
    )
    return store


def update_store(
    db: Session,
    store: Store,
    req: StoreUpdateRequest,
    actor_user_id: uuid.UUID,
    ip_address: str,
    request_id: str,
) -> Store:
    data = req.model_dump(exclude_unset=True)
    for field, val in data.items():
        setattr(store, field, val)
    write_audit_log(
        db,
        action="STORE_UPDATED",
        entity_type="store",
        entity_id=str(store.id),
        merchant_id=store.merchant_id,
        actor_user_id=actor_user_id,
        details={"updated_fields": sorted(data.keys())},
        ip_address=ip_address,
        request_id=request_id,
    )
    db.commit()
    db.refresh(store)
    return store


def resolve_public_store_by_slug_or_host(
    db: Session,
    *,
    slug: Optional[str] = None,
    host_header: Optional[str] = None,
) -> Store:
    """
    Safely resolves an active, public storefront from a validated slug or Host header
    (<slug>.localhost:<port> or <slug>.marhaba.com). Rejects host-header manipulation.
    """
    settings = get_settings()
    extracted_slug: Optional[str] = None

    if slug:
        extracted_slug = validate_store_slug(slug)
    elif host_header:
        host_clean = host_header.strip().lower().split(":")[0]
        if host_clean.endswith(".localhost"):
            candidate = host_clean[: -len(".localhost")]
            if "." not in candidate:
                extracted_slug = validate_store_slug(candidate)
        elif host_clean.endswith(f".{settings.platform_base_domain}"):
            candidate = host_clean[: -(len(settings.platform_base_domain) + 1)]
            if "." not in candidate:
                extracted_slug = validate_store_slug(candidate)

    if not extracted_slug:
        raise AppError("STORE_NOT_FOUND", "No storefront matched this host.", status_code=404)

    apply_rls_context(db, is_platform_admin=True)
    store = (
        db.query(Store)
        .filter(Store.slug == extracted_slug, Store.status == "ACTIVE", Store.is_public.is_(True))
        .first()
    )
    if store is None:
        raise AppError("STORE_NOT_FOUND", "Storefront not found or currently unavailable.", status_code=404)

    # Lock subsequent queries in this transaction strictly to the resolved store's merchant_id!
    apply_rls_context(db, merchant_id=store.merchant_id, is_platform_admin=False)
    return store
