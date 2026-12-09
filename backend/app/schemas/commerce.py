from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional
import uuid
from pydantic import BaseModel, EmailStr, Field


class ShippingZoneCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    postal_prefix: Optional[str] = Field(None, max_length=16)
    price_amount: Decimal = Field(Decimal("4.90"), ge=Decimal("0.00"))
    free_over_amount: Optional[Decimal] = Field(None, ge=Decimal("0.00"))
    estimated_days: str = Field("2-4 Werktage", max_length=64)
    is_pickup: bool = False
    is_active: bool = True


class ShippingZoneResponse(BaseModel):
    id: uuid.UUID
    store_id: uuid.UUID
    name: str
    country_code: str
    postal_prefix: Optional[str]
    price_amount: str
    free_over_amount: Optional[str]
    estimated_days: str
    is_pickup: bool
    is_active: bool


class CheckoutItemInput(BaseModel):
    product_id: uuid.UUID
    quantity: Decimal = Field(..., gt=Decimal("0.000"))


class DeliveryAddressInput(BaseModel):
    street: str = Field(..., min_length=2, max_length=200)
    postal_code: str = Field(..., min_length=4, max_length=16)
    city: str = Field(..., min_length=2, max_length=120)
    country_code: str = Field("DE", pattern="^DE$")


class CheckoutRequest(BaseModel):
    items: List[CheckoutItemInput] = Field(..., min_length=1)
    customer_name: str = Field(..., min_length=2, max_length=200)
    customer_email: Optional[EmailStr] = None
    customer_phone: str = Field(..., min_length=5, max_length=64)
    fulfillment_type: str = Field("SHIPPING", pattern="^(SHIPPING|PICKUP)$")
    shipping_zone_id: Optional[uuid.UUID] = None
    shipping_address: Optional[DeliveryAddressInput] = None
    delivery_notes: Optional[str] = Field(None, max_length=500)
    payment_method: str = Field(..., pattern="^(cod|bank_transfer)$")


class OrderTransitionRequest(BaseModel):
    to_status: str = Field(
        ...,
        pattern="^(RECEIVED_BY_POS|ACCEPTED|REJECTED|PROCESSING|READY_FOR_SHIPPING|SHIPPED|DELIVERED|CANCELLED|REFUNDED)$",
    )
    reason: Optional[str] = Field(None, max_length=500)
    tracking_reference: Optional[str] = Field(None, max_length=128)
    pos_sale_id: Optional[int] = None
    pos_invoice_number: Optional[str] = Field(None, max_length=64)


class ConfirmPaymentRequest(BaseModel):
    transaction_reference: Optional[str] = Field(None, max_length=128)
    collection_channel: Optional[str] = Field(
        None,
        pattern="^(BANK_TRANSFER|COURIER_COD|IN_STORE_PICKUP_CASH|IN_STORE_PICKUP_CARD)$",
    )


class RefundPaymentRequest(BaseModel):
    amount: Decimal = Field(..., gt=Decimal("0.00"))
    reason: str = Field(..., min_length=3, max_length=500)


class OrderItemResponse(BaseModel):
    id: uuid.UUID
    product_id: Optional[uuid.UUID]
    sku: str
    product_title: str
    quantity: str
    unit_price: str
    tax_rate: str
    net_amount: str
    tax_amount: str
    gross_amount: str


class OrderHistoryResponse(BaseModel):
    id: uuid.UUID
    from_status: Optional[str]
    to_status: str
    actor_type: str
    reason: Optional[str]
    created_at: datetime


class PaymentLedgerResponse(BaseModel):
    id: uuid.UUID
    order_id: uuid.UUID
    pos_sale_id: Optional[int]
    payment_method: str
    payment_provider: str
    payment_status: str
    collection_channel: str
    settlement_status: str
    refund_status: str
    amount: str
    refunded_amount: str
    currency_code: str
    transaction_reference: Optional[str]
    collected_at: Optional[datetime]
    settled_at: Optional[datetime]
    created_at: datetime


class OrderResponse(BaseModel):
    id: uuid.UUID
    merchant_id: uuid.UUID
    store_id: uuid.UUID
    customer_id: Optional[uuid.UUID]
    order_number: str
    tracking_token: str
    fulfillment_type: str
    status: str
    currency_code: str
    pricing_mode: str
    tax_mode: str
    subtotal_amount: str
    net_total_amount: str
    tax_amount: str
    shipping_amount: str
    total_amount: str
    tax_breakdown_json: Dict[str, Any]
    payment_method: str
    payment_status: str
    customer_name: str
    customer_email: Optional[str]
    customer_phone: Optional[str]
    shipping_zone_name: Optional[str]
    shipping_address_json: Dict[str, Any]
    delivery_notes: Optional[str]
    tracking_reference: Optional[str]
    pos_sale_id: Optional[int]
    pos_invoice_number: Optional[str]
    sale_converted_at: Optional[datetime]
    items: List[OrderItemResponse] = []
    history: List[OrderHistoryResponse] = []
    payments: List[PaymentLedgerResponse] = []
    created_at: datetime
    updated_at: datetime


class CustomerResponse(BaseModel):
    id: uuid.UUID
    store_id: uuid.UUID
    full_name: str
    email: Optional[str]
    phone: Optional[str]
    default_address_json: Dict[str, Any]
    order_count: int = 0
    total_spent_eur: str = "0.00"
    created_at: datetime


class DeviceRegisterRequest(BaseModel):
    device_name: str = Field(..., min_length=2, max_length=120)
    pos_machine_id: str = Field(..., min_length=6, max_length=64)
    pos_app_version: Optional[str] = Field("2.0.0", max_length=32)


class DeviceResponse(BaseModel):
    id: uuid.UUID
    store_id: uuid.UUID
    device_name: str
    pos_machine_id: str
    is_primary: bool
    status: str
    sync_epoch: int
    pos_app_version: Optional[str]
    last_heartbeat_at: Optional[datetime]
    last_sync_at: Optional[datetime]
    created_at: datetime
    device_token: Optional[str] = None
