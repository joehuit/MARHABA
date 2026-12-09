from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid
from pydantic import BaseModel, Field, field_validator


ALLOWED_DE_VAT_RATES = {Decimal("19.00"), Decimal("7.00"), Decimal("0.00")}


class CategoryCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    slug: Optional[str] = Field(None, min_length=2, max_length=160)
    description: Optional[str] = None
    parent_id: Optional[uuid.UUID] = None
    sort_order: int = 0
    is_active: bool = True


class CategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=160)
    description: Optional[str] = None
    parent_id: Optional[uuid.UUID] = None
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class CategoryResponse(BaseModel):
    id: uuid.UUID
    merchant_id: uuid.UUID
    store_id: uuid.UUID
    parent_id: Optional[uuid.UUID]
    name: str
    slug: str
    description: Optional[str]
    sort_order: int
    is_active: bool
    created_at: datetime


class ProductImageResponse(BaseModel):
    id: uuid.UUID
    storage_key: str
    url: str
    content_type: str
    file_size_bytes: int
    alt_text: Optional[str]
    source: str
    sort_order: int
    is_primary: bool


class InventorySummary(BaseModel):
    physical_stock: str
    reserved_online_stock: str
    safety_stock: str
    max_online_allocation: Optional[str]
    available_online_stock: str
    last_pos_sync_at: Optional[datetime]


class ProductCreateRequest(BaseModel):
    sku: str = Field(..., min_length=2, max_length=64)
    barcode: Optional[str] = Field(None, max_length=64)
    pos_name: str = Field(..., min_length=2, max_length=220)
    online_title: Optional[str] = Field(None, min_length=2, max_length=220)
    slug: Optional[str] = Field(None, min_length=2, max_length=220)
    online_description: Optional[str] = None
    category_id: Optional[uuid.UUID] = None
    unit: str = Field("Stück", max_length=32)
    track_stock: bool = True
    price_amount: Decimal = Field(..., ge=Decimal("0.00"))
    promo_price_amount: Optional[Decimal] = Field(None, ge=Decimal("0.00"))
    currency_code: str = Field("EUR", min_length=3, max_length=3)
    tax_rate: Decimal = Field(..., description="Explicit German VAT rate: 19.00, 7.00, or 0.00")
    tax_class: str = Field("STANDARD", pattern="^(STANDARD|REDUCED|EXEMPT)$")
    seo_title: Optional[str] = Field(None, max_length=160)
    seo_description: Optional[str] = Field(None, max_length=320)
    is_published_online: bool = True
    initial_stock: Decimal = Field(Decimal("0.000"), ge=Decimal("0.000"))
    safety_stock: Decimal = Field(Decimal("0.000"), ge=Decimal("0.000"))
    max_online_allocation: Optional[Decimal] = Field(None, ge=Decimal("0.000"))

    @field_validator("currency_code")
    @classmethod
    def check_eur(cls, v: str) -> str:
        clean = v.strip().upper()
        if clean != "EUR":
            raise ValueError("Wave 1 only supports EUR currency.")
        return clean

    @field_validator("tax_rate")
    @classmethod
    def check_de_vat(cls, v: Decimal) -> Decimal:
        q = v.quantize(Decimal("0.01"))
        if q not in ALLOWED_DE_VAT_RATES:
            raise ValueError("Wave 1 Germany VAT rate must be 19.00, 7.00, or 0.00.")
        return q


class ProductUpdateRequest(BaseModel):
    barcode: Optional[str] = Field(None, max_length=64)
    pos_name: Optional[str] = Field(None, min_length=2, max_length=220)
    online_title: Optional[str] = Field(None, min_length=2, max_length=220)
    online_description: Optional[str] = None
    category_id: Optional[uuid.UUID] = None
    unit: Optional[str] = Field(None, max_length=32)
    track_stock: Optional[bool] = None
    price_amount: Optional[Decimal] = Field(None, ge=Decimal("0.00"))
    promo_price_amount: Optional[Decimal] = Field(None, ge=Decimal("0.00"))
    tax_rate: Optional[Decimal] = None
    tax_class: Optional[str] = Field(None, pattern="^(STANDARD|REDUCED|EXEMPT)$")
    seo_title: Optional[str] = Field(None, max_length=160)
    seo_description: Optional[str] = Field(None, max_length=320)
    is_published_online: Optional[bool] = None
    is_active_pos: Optional[bool] = None

    @field_validator("tax_rate")
    @classmethod
    def check_de_vat(cls, v: Optional[Decimal]) -> Optional[Decimal]:
        if v is None:
            return None
        q = v.quantize(Decimal("0.01"))
        if q not in ALLOWED_DE_VAT_RATES:
            raise ValueError("Wave 1 Germany VAT rate must be 19.00, 7.00, or 0.00.")
        return q


class InventoryPolicyUpdateRequest(BaseModel):
    physical_stock: Optional[Decimal] = Field(None, ge=Decimal("0.000"))
    safety_stock: Optional[Decimal] = Field(None, ge=Decimal("0.000"))
    max_online_allocation: Optional[Decimal] = Field(None, ge=Decimal("0.000"))


class ProductResponse(BaseModel):
    id: uuid.UUID
    merchant_id: uuid.UUID
    store_id: uuid.UUID
    category_id: Optional[uuid.UUID]
    sku: str
    barcode: Optional[str]
    pos_name: str
    online_title: str
    slug: str
    online_description: Optional[str]
    unit: str
    track_stock: bool
    is_active_pos: bool
    is_published_online: bool
    price_amount: str
    promo_price_amount: Optional[str]
    currency_code: str
    tax_rate: str
    tax_class: str
    seo_title: Optional[str]
    seo_description: Optional[str]
    version: int
    inventory: Optional[InventorySummary] = None
    images: List[ProductImageResponse] = []
    created_at: datetime
    updated_at: datetime
