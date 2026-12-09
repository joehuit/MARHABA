from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple
import uuid
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import apply_rls_context
from app.core.exceptions import AppError
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    verify_password,
)
from app.models import Merchant, MerchantMember, RefreshToken, User
from app.schemas.auth import (
    AuthTokenResponse,
    ChangePasswordRequest,
    LoginRequest,
    MembershipSummary,
    RegisterRequest,
    UserProfileResponse,
)
from app.services.audit_service import write_audit_log
from app.services.store_service import provision_store


def _build_user_profile(
    db: Session,
    user: User,
    active_merchant_id: Optional[uuid.UUID] = None,
    active_role: Optional[str] = None,
) -> UserProfileResponse:
    apply_rls_context(db, is_platform_admin=True)
    rows = (
        db.query(MerchantMember, Merchant)
        .join(Merchant, Merchant.id == MerchantMember.merchant_id)
        .filter(MerchantMember.user_id == user.id, MerchantMember.is_active.is_(True))
        .all()
    )
    memberships: List[MembershipSummary] = [
        MembershipSummary(
            merchant_id=m.id,
            merchant_name=m.display_name,
            role=mm.role,
            status=m.status,
        )
        for mm, m in rows
    ]
    if active_merchant_id is None and memberships:
        active_merchant_id = memberships[0].merchant_id
        active_role = memberships[0].role

    return UserProfileResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        preferred_language=user.preferred_language,
        is_active=user.is_active,
        is_platform_admin=user.is_platform_admin,
        last_login_at=user.last_login_at,
        active_merchant_id=active_merchant_id,
        active_role=active_role,
        memberships=memberships,
    )


def _issue_session_tokens(
    db: Session,
    user: User,
    merchant_id: Optional[uuid.UUID],
    role: Optional[str],
    family_id: Optional[uuid.UUID] = None,
) -> Tuple[str, str, int]:
    settings = get_settings()
    access = create_access_token(
        user_id=str(user.id),
        email=user.email,
        merchant_id=str(merchant_id) if merchant_id else None,
        role=role,
        is_platform_admin=user.is_platform_admin,
    )
    raw_refresh = generate_opaque_token(40)
    fam = family_id or uuid.uuid4()
    expires_at = datetime.now(timezone.utc) + timedelta(days=settings.jwt_refresh_token_expire_days)
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_opaque_token(raw_refresh),
            family_id=fam,
            expires_at=expires_at,
        )
    )
    return access, raw_refresh, settings.jwt_access_token_expire_minutes * 60


def register_merchant_owner(
    db: Session,
    req: RegisterRequest,
    ip_address: str,
    request_id: str,
) -> AuthTokenResponse:
    settings = get_settings()
    email_norm = req.email.strip().lower()
    if db.query(User).filter(User.email == email_norm).first():
        raise AppError("EMAIL_ALREADY_REGISTERED", "An account with this email already exists.", status_code=409)

    user = User(
        email=email_norm,
        password_hash=hash_password(req.password),
        full_name=req.full_name.strip(),
        preferred_language=req.preferred_language,
        is_active=True,
        is_email_verified=False,
        is_platform_admin=False,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()

    merchant = Merchant(
        legal_name=req.merchant_legal_name.strip(),
        display_name=(req.merchant_display_name or req.merchant_legal_name).strip(),
        country_code=settings.wave1_country_code,
        currency_code=settings.wave1_currency_code,
        default_locale=settings.wave1_default_locale,
        timezone=settings.wave1_timezone,
        tax_mode="STANDARD",
        status="ACTIVE",
    )
    db.add(merchant)
    db.flush()

    apply_rls_context(db, merchant_id=merchant.id, is_platform_admin=False)
    member = MerchantMember(merchant_id=merchant.id, user_id=user.id, role="owner", is_active=True)
    db.add(member)
    db.flush()

    if req.initial_store_slug:
        provision_store(
            db=db,
            merchant_id=merchant.id,
            slug=req.initial_store_slug,
            display_name=req.initial_store_name or merchant.display_name,
            actor_user_id=user.id,
            ip_address=ip_address,
            request_id=request_id,
            is_public=True,
        )

    write_audit_log(
        db,
        action="MERCHANT_REGISTERED",
        entity_type="merchant",
        entity_id=str(merchant.id),
        merchant_id=merchant.id,
        actor_user_id=user.id,
        details={"email": email_norm, "country": merchant.country_code, "currency": merchant.currency_code},
        ip_address=ip_address,
        request_id=request_id,
    )

    access, refresh, expires_in = _issue_session_tokens(db, user, merchant.id, "owner")
    db.commit()
    profile = _build_user_profile(db, user, active_merchant_id=merchant.id, active_role="owner")
    return AuthTokenResponse(
        access_token=access,
        refresh_token=refresh,
        expires_in=expires_in,
        user=profile,
    )


def login_user(
    db: Session,
    req: LoginRequest,
    ip_address: str,
    request_id: str,
) -> AuthTokenResponse:
    email_norm = req.email.strip().lower()
    user = db.query(User).filter(User.email == email_norm).first()
    if user is None or not verify_password(req.password, user.password_hash):
        apply_rls_context(db, is_platform_admin=True)
        write_audit_log(
            db,
            action="USER_LOGIN_FAILED",
            entity_type="user",
            entity_id=str(user.id) if user else None,
            actor_type="ANONYMOUS",
            details={"email": email_norm},
            ip_address=ip_address,
            request_id=request_id,
        )
        db.commit()
        raise AppError("INVALID_CREDENTIALS", "Invalid email or password.", status_code=401)

    if not user.is_active:
        raise AppError("USER_INACTIVE", "This account has been deactivated.", status_code=403)

    profile = _build_user_profile(db, user)
    user.last_login_at = datetime.now(timezone.utc)
    access, refresh, expires_in = _issue_session_tokens(
        db, user, profile.active_merchant_id, profile.active_role
    )
    write_audit_log(
        db,
        action="USER_LOGIN_SUCCESS",
        entity_type="user",
        entity_id=str(user.id),
        merchant_id=profile.active_merchant_id,
        actor_user_id=user.id,
        actor_type="PLATFORM_ADMIN" if user.is_platform_admin else "MERCHANT_USER",
        details={"email": email_norm},
        ip_address=ip_address,
        request_id=request_id,
    )
    db.commit()
    return AuthTokenResponse(
        access_token=access,
        refresh_token=refresh,
        expires_in=expires_in,
        user=profile,
    )


def rotate_refresh_token(
    db: Session,
    raw_refresh_token: str,
    ip_address: str,
    request_id: str,
) -> AuthTokenResponse:
    now = datetime.now(timezone.utc)
    digest = hash_opaque_token(raw_refresh_token)
    rt = db.query(RefreshToken).filter(RefreshToken.token_hash == digest).first()
    if rt is None:
        raise AppError("INVALID_REFRESH_TOKEN", "Refresh token is invalid.", status_code=401)

    # Replay / reuse detection: if an already-revoked token is presented again, revoke entire family!
    if rt.revoked_at is not None:
        apply_rls_context(db, is_platform_admin=True)
        db.query(RefreshToken).filter(
            RefreshToken.family_id == rt.family_id,
            RefreshToken.revoked_at.is_(None),
        ).update({"revoked_at": now})
        write_audit_log(
            db,
            action="REFRESH_TOKEN_REPLAY_DETECTED",
            entity_type="refresh_token",
            entity_id=str(rt.family_id),
            actor_user_id=rt.user_id,
            actor_type="SECURITY",
            details={"family_id": str(rt.family_id)},
            ip_address=ip_address,
            request_id=request_id,
        )
        db.commit()
        raise AppError(
            "REFRESH_TOKEN_REUSED",
            "Refresh token reuse detected. Session family has been revoked.",
            status_code=401,
        )

    exp = rt.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp <= now:
        raise AppError("REFRESH_TOKEN_EXPIRED", "Refresh token has expired.", status_code=401)

    user = db.get(User, rt.user_id)
    if user is None or not user.is_active:
        raise AppError("USER_INACTIVE", "Account is inactive.", status_code=401)

    rt.revoked_at = now
    profile = _build_user_profile(db, user)
    access, new_refresh, expires_in = _issue_session_tokens(
        db,
        user,
        profile.active_merchant_id,
        profile.active_role,
        family_id=rt.family_id,
    )
    db.commit()
    return AuthTokenResponse(
        access_token=access,
        refresh_token=new_refresh,
        expires_in=expires_in,
        user=profile,
    )


def revoke_refresh_token(db: Session, raw_refresh_token: str, user_id: uuid.UUID) -> None:
    now = datetime.now(timezone.utc)
    digest = hash_opaque_token(raw_refresh_token)
    rt = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == digest, RefreshToken.user_id == user_id)
        .first()
    )
    if rt is not None:
        db.query(RefreshToken).filter(
            RefreshToken.family_id == rt.family_id,
            RefreshToken.revoked_at.is_(None),
        ).update({"revoked_at": now})
        db.commit()


def change_password(
    db: Session,
    user: User,
    req: ChangePasswordRequest,
    merchant_id: Optional[uuid.UUID],
    ip_address: str,
    request_id: str,
) -> None:
    if not verify_password(req.current_password, user.password_hash):
        raise AppError("INVALID_CURRENT_PASSWORD", "Current password is incorrect.", status_code=400)
    if req.current_password == req.new_password:
        raise AppError("PASSWORD_UNCHANGED", "New password must differ from current password.", status_code=400)

    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(req.new_password)
    apply_rls_context(db, merchant_id=merchant_id, is_platform_admin=(merchant_id is None))
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked_at.is_(None),
    ).update({"revoked_at": now})
    write_audit_log(
        db,
        action="PASSWORD_CHANGED",
        entity_type="user",
        entity_id=str(user.id),
        merchant_id=merchant_id,
        actor_user_id=user.id,
        details={},
        ip_address=ip_address,
        request_id=request_id,
    )
    db.commit()
