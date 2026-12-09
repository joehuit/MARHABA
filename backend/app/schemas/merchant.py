from datetime import datetime
from typing import Any, Dict, Optional
import uuid
from pydantic import BaseModel, EmailStr, Field


class MerchantUpdateRequest(BaseModel):
    legal_name: Optional[str] = Field(None, min_length=2, max_length=255)
    display_name: Optional[str] = Field(None, min_length=2, max_length=255)
    vat_id: Optional[str] = Field(None, max_length=64)
    tax_mode: Optional[str] = Field(None, pattern="^(STANDARD|KLEINUNTERNEHMER_19|EXEMPT)$")


class MerchantResponse(BaseModel):
    id: uuid.UUID
    legal_name: str
    display_name: str
    country_code: str
    currency_code: str
    default_locale: str
    timezone: str
    vat_id: Optional[str]
    tax_mode: str
    status: str
    created_at: datetime


class StoreCreateRequest(BaseModel):
    slug: str = Field(..., min_length=3, max_length=63)
    display_name: str = Field(..., min_length=2, max_length=200)
    tagline: Optional[str] = Field(None, max_length=300)
    pricing_mode: str = Field("BRUTTO", pattern="^(BRUTTO|NETTO)$")
    tax_mode: str = Field("STANDARD", pattern="^(STANDARD|KLEINUNTERNEHMER_19|EXEMPT)$")
    primary_color: str = Field("#234292", pattern="^#[0-9A-Fa-f]{6}$")
    accent_color: str = Field("#38CAC8", pattern="^#[0-9A-Fa-f]{6}$")
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = Field(None, max_length=64)
    contact_address: Optional[str] = None
    is_public: bool = True


class StoreUpdateRequest(BaseModel):
    display_name: Optional[str] = Field(None, min_length=2, max_length=200)
    tagline: Optional[str] = Field(None, max_length=300)
    pricing_mode: Optional[str] = Field(None, pattern="^(BRUTTO|NETTO)$")
    tax_mode: Optional[str] = Field(None, pattern="^(STANDARD|KLEINUNTERNEHMER_19|EXEMPT)$")
    primary_color: Optional[str] = Field(None, pattern="^#[0-9A-Fa-f]{6}$")
    accent_color: Optional[str] = Field(None, pattern="^#[0-9A-Fa-f]{6}$")
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = Field(None, max_length=64)
    contact_address: Optional[str] = None
    policies_json: Optional[Dict[str, Any]] = None
    stale_warning_minutes: Optional[int] = Field(None, ge=5, le=10080)
    auto_pause_checkout_minutes: Optional[int] = Field(None, ge=15, le=43200)
    is_public: Optional[bool] = None


class StoreResponse(BaseModel):
    id: uuid.UUID
    merchant_id: uuid.UUID
    slug: str
    subdomain: str
    local_url: str
    display_name: str
    tagline: Optional[str]
    country_code: str
    currency_code: str
    default_language: str
    default_locale: str
    timezone: str
    pricing_mode: str
    tax_mode: str
    logo_storage_key: Optional[str]
    primary_color: str
    accent_color: str
    contact_email: Optional[str]
    contact_phone: Optional[str]
    contact_address: Optional[str]
    policies_json: Dict[str, Any]
    stale_warning_minutes: int
    auto_pause_checkout_minutes: Optional[int]
    last_pos_sync_at: Optional[datetime]
    status: str
    is_public: bool
    created_at: datetime


class AuditLogResponse(BaseModel):
    id: uuid.UUID
    merchant_id: Optional[uuid.UUID]
    actor_user_id: Optional[uuid.UUID]
    actor_type: str
    action: str
    entity_type: str
    entity_id: Optional[str]
    details: Dict[str, Any]
    ip_address: Optional[str]
    request_id: Optional[str]
    created_at: datetime
