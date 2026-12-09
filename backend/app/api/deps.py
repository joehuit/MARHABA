from dataclasses import dataclass
from typing import Callable, Optional
import uuid
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.core.database import apply_rls_context, get_db
from app.core.exceptions import AppError
from app.core.security import decode_access_token
from app.models import Merchant, MerchantMember, Store, User


bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class AuthContext:
    user: User
    merchant_id: Optional[uuid.UUID]
    role: Optional[str]
    is_platform_admin: bool
    request_id: str
    ip_address: str


def _extract_ip(request: Request) -> str:
    return request.client.host if request.client else "127.0.0.1"


def _extract_request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "") or ""


def get_current_auth(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthContext:
    if creds is None or not creds.credentials:
        raise AppError("UNAUTHORIZED", "Authentication required.", status_code=401)
    try:
        payload = decode_access_token(creds.credentials)
    except jwt.ExpiredSignatureError:
        raise AppError("TOKEN_EXPIRED", "Access token has expired.", status_code=401)
    except jwt.InvalidTokenError:
        raise AppError("INVALID_TOKEN", "Invalid authentication token.", status_code=401)

    try:
        user_uuid = uuid.UUID(str(payload["sub"]))
    except ValueError:
        raise AppError("INVALID_TOKEN", "Malformed user subject in token.", status_code=401)

    user = db.get(User, user_uuid)
    if user is None or not user.is_active:
        raise AppError("USER_INACTIVE", "User account is inactive or not found.", status_code=401)

    merchant_uuid: Optional[uuid.UUID] = None
    if payload.get("merchant_id"):
        try:
            merchant_uuid = uuid.UUID(str(payload["merchant_id"]))
        except ValueError:
            raise AppError("INVALID_TOKEN", "Malformed merchant context in token.", status_code=401)

    return AuthContext(
        user=user,
        merchant_id=merchant_uuid,
        role=payload.get("role"),
        is_platform_admin=bool(user.is_platform_admin and payload.get("is_platform_admin")),
        request_id=_extract_request_id(request),
        ip_address=_extract_ip(request),
    )


def get_tenant_context(
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
) -> AuthContext:
    """
    Derives tenant identity strictly from verified merchant membership in DB.
    Never trusts browser-supplied merchant_id parameters.
    Applies transaction-local PostgreSQL RLS context.
    """
    if auth.merchant_id is None:
        raise AppError("NO_MERCHANT_CONTEXT", "No active merchant membership.", status_code=403)

    # Set RLS context for this merchant before querying tenant-scoped tables
    apply_rls_context(db, merchant_id=auth.merchant_id, is_platform_admin=False)

    member = (
        db.query(MerchantMember)
        .filter(
            MerchantMember.merchant_id == auth.merchant_id,
            MerchantMember.user_id == auth.user.id,
            MerchantMember.is_active.is_(True),
        )
        .first()
    )
    if member is None:
        raise AppError("FORBIDDEN_TENANT", "You do not have access to this merchant.", status_code=403)

    merchant = db.get(Merchant, auth.merchant_id)
    if merchant is None or merchant.status != "ACTIVE":
        raise AppError("MERCHANT_SUSPENDED", "Merchant account is not active.", status_code=403)

    auth.role = member.role
    return auth


def require_merchant_role(*allowed_roles: str) -> Callable:
    def _dep(ctx: AuthContext = Depends(get_tenant_context)) -> AuthContext:
        if ctx.role not in allowed_roles:
            raise AppError(
                "INSUFFICIENT_ROLE",
                f"Action requires one of roles: {', '.join(allowed_roles)}.",
                status_code=403,
            )
        return ctx

    return _dep


def require_platform_admin(
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
) -> AuthContext:
    if not auth.is_platform_admin or not auth.user.is_platform_admin:
        raise AppError("ADMIN_REQUIRED", "Platform administrator privileges required.", status_code=403)
    apply_rls_context(db, merchant_id=None, is_platform_admin=True)
    return auth


def get_owned_store_or_404(db: Session, store_id: uuid.UUID, merchant_id: uuid.UUID) -> Store:
    """Fetches a store strictly owned by merchant_id; returns 404 on cross-tenant access to prevent IDOR."""
    store = (
        db.query(Store)
        .filter(Store.id == store_id, Store.merchant_id == merchant_id, Store.status != "DELETED")
        .first()
    )
    if store is None:
        raise AppError("STORE_NOT_FOUND", "Store not found.", status_code=404)
    return store
