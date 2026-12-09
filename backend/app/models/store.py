from datetime import datetime
from typing import Optional
import uuid
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class Store(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "stores"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    slug: Mapped[str] = mapped_column(String(63), unique=True, nullable=False, index=True)
    subdomain: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(200), nullable=False)
    tagline: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)

    # Wave 1 Germany-only defaults (extensible for future markets)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="DE")
    currency_code: Mapped[str] = mapped_column(String(3), nullable=False, default="EUR")
    default_language: Mapped[str] = mapped_column(String(10), nullable=False, default="de")
    default_locale: Mapped[str] = mapped_column(String(16), nullable=False, default="de-DE")
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="Europe/Berlin")

    # Tax & pricing settings (Germany MwSt — configurable per product, never blind 19%)
    pricing_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="BRUTTO")  # BRUTTO | NETTO
    tax_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="STANDARD")  # STANDARD | KLEINUNTERNEHMER_19 | EXEMPT

    # Branding & Contact
    logo_storage_key: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    primary_color: Mapped[str] = mapped_column(String(16), nullable=False, default="#234292")
    accent_color: Mapped[str] = mapped_column(String(16), nullable=False, default="#38CAC8")
    contact_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    contact_phone: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    contact_address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    policies_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Offline POS Inventory Protection settings
    stale_warning_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=60)
    auto_pause_checkout_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    last_pos_sync_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    status: Mapped[str] = mapped_column(String(32), nullable=False, default="ACTIVE")  # ACTIVE | SUSPENDED | DELETED
    is_public: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class StoreDomain(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Reserved schema for deferred custom domains (OQ-07: Post-Wave 1).
    Not exposed via active TLS provisioning endpoints during Phase 1.
    """
    __tablename__ = "store_domains"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    domain: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    verification_token: Mapped[str] = mapped_column(String(128), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="PENDING_DNS")
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (UniqueConstraint("store_id", "domain", name="uq_store_domains_store_domain"),)


class SlugTombstone(Base, UUIDPrimaryKeyMixin):
    """Subdomain takeover protection (OQ-07): prevents immediate slug recycling."""
    __tablename__ = "slug_tombstones"

    slug: Mapped[str] = mapped_column(String(63), unique=True, nullable=False, index=True)
    former_merchant_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    locked_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
