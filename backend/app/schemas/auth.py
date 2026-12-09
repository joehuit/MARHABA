from datetime import datetime
from typing import List, Optional
import uuid
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=200)
    merchant_legal_name: str = Field(..., min_length=2, max_length=255)
    merchant_display_name: Optional[str] = Field(None, min_length=2, max_length=255)
    preferred_language: str = Field("de", pattern="^(de|en|fr|ar)$")
    initial_store_slug: Optional[str] = Field(None, min_length=3, max_length=63)
    initial_store_name: Optional[str] = Field(None, min_length=2, max_length=200)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(..., min_length=16, max_length=512)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class MembershipSummary(BaseModel):
    merchant_id: uuid.UUID
    merchant_name: str
    role: str
    status: str


class UserProfileResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    preferred_language: str
    is_active: bool
    is_platform_admin: bool
    last_login_at: Optional[datetime] = None
    active_merchant_id: Optional[uuid.UUID] = None
    active_role: Optional[str] = None
    memberships: List[MembershipSummary] = []


class AuthTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int
    user: UserProfileResponse
