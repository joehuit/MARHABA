from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_current_auth
from app.core.database import get_db
from app.schemas.auth import (
    AuthTokenResponse,
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    UserProfileResponse,
)
from app.services.auth_service import (
    _build_user_profile,
    change_password,
    login_user,
    register_merchant_owner,
    revoke_refresh_token,
    rotate_refresh_token,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthTokenResponse, status_code=201)
def register_endpoint(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    ip = request.client.host if request.client else "127.0.0.1"
    rid = getattr(request.state, "request_id", "")
    return register_merchant_owner(db, req, ip_address=ip, request_id=rid)


@router.post("/login", response_model=AuthTokenResponse)
def login_endpoint(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    ip = request.client.host if request.client else "127.0.0.1"
    rid = getattr(request.state, "request_id", "")
    return login_user(db, req, ip_address=ip, request_id=rid)


@router.post("/refresh", response_model=AuthTokenResponse)
def refresh_endpoint(req: RefreshRequest, request: Request, db: Session = Depends(get_db)):
    ip = request.client.host if request.client else "127.0.0.1"
    rid = getattr(request.state, "request_id", "")
    return rotate_refresh_token(db, req.refresh_token, ip_address=ip, request_id=rid)


@router.post("/logout", status_code=204)
def logout_endpoint(
    req: RefreshRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    revoke_refresh_token(db, req.refresh_token, auth.user.id)
    return None


@router.get("/me", response_model=UserProfileResponse)
def me_endpoint(auth: AuthContext = Depends(get_current_auth), db: Session = Depends(get_db)):
    return _build_user_profile(db, auth.user, active_merchant_id=auth.merchant_id, active_role=auth.role)


@router.post("/change-password", status_code=204)
def change_password_endpoint(
    req: ChangePasswordRequest,
    auth: AuthContext = Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    change_password(
        db=db,
        user=auth.user,
        req=req,
        merchant_id=auth.merchant_id,
        ip_address=auth.ip_address,
        request_id=auth.request_id,
    )
    return None
