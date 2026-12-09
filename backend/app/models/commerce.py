from datetime import datetime
from decimal import Decimal
from typing import Optional
import uuid
from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin, utcnow


class Customer(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "customers"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    phone: Mapped[Optional[str]] = mapped_column(String(64), nullable=True, index=True)
    default_address_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class ShippingZone(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "shipping_zones"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="DE")
    postal_prefix: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    price_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, default=Decimal("4.90"))
    free_over_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(14, 2), nullable=True)
    estimated_days: Mapped[str] = mapped_column(String(64), nullable=False, default="2-4 Werktage")
    is_pickup: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class Order(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "orders"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    customer_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("customers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    order_number: Mapped[str] = mapped_column(String(48), unique=True, nullable=False, index=True)
    tracking_token: Mapped[str] = mapped_column(String(64), nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(128), nullable=False)

    fulfillment_type: Mapped[str] = mapped_column(String(16), nullable=False, default="SHIPPING")  # SHIPPING | PICKUP
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="NEW", index=True)

    currency_code: Mapped[str] = mapped_column(String(3), nullable=False, default="EUR")
    pricing_mode: Mapped[str] = mapped_column(String(16), nullable=False, default="BRUTTO")
    tax_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="STANDARD")

    subtotal_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    net_total_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    tax_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    shipping_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, default=Decimal("0.00"))
    total_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    tax_breakdown_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    payment_method: Mapped[str] = mapped_column(String(32), nullable=False)  # cod | bank_transfer
    payment_status: Mapped[str] = mapped_column(String(32), nullable=False, default="PENDING")

    customer_name: Mapped[str] = mapped_column(String(200), nullable=False)
    customer_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    customer_phone: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    shipping_zone_name: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    shipping_address_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    delivery_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    tracking_reference: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)

    # Dispatch / Handover POS Sale Linkage (OQ-03)
    pos_sale_id: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    pos_invoice_number: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    sale_converted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    __table_args__ = (
        UniqueConstraint("store_id", "idempotency_key", name="uq_orders_store_idempotency"),
        Index("ix_orders_merchant_store_status", "merchant_id", "store_id", "status"),
    )


class OrderItem(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "order_items"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    product_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    sku: Mapped[str] = mapped_column(String(64), nullable=False)
    product_title: Mapped[str] = mapped_column(String(220), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(14, 3), nullable=False)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    tax_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    net_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    tax_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    gross_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)


class OrderStatusHistory(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "order_status_history"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    from_status: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    to_status: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_type: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_id: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class StockReservation(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "stock_reservations"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(14, 3), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="ACTIVE")  # ACTIVE | CONSUMED | RELEASED | EXPIRED
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class PaymentLedgerEntry(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Separate Cloud Payment & Settlement Ledger (OQ-04)."""
    __tablename__ = "payment_ledger_entries"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    pos_sale_id: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    payment_method: Mapped[str] = mapped_column(String(32), nullable=False)  # cod | bank_transfer
    payment_provider: Mapped[str] = mapped_column(String(48), nullable=False)  # manual_cod | manual_bank_transfer
    payment_status: Mapped[str] = mapped_column(String(32), nullable=False)  # PENDING | AWAITING_COLLECTION | PAID | REFUNDED | VOIDED
    collection_channel: Mapped[str] = mapped_column(String(48), nullable=False)  # BANK_TRANSFER | COURIER_COD | IN_STORE_PICKUP_CASH | IN_STORE_PICKUP_CARD
    settlement_status: Mapped[str] = mapped_column(String(32), nullable=False, default="UNSETTLED")  # UNSETTLED | PENDING_REMITTANCE | SETTLED | RECONCILED
    refund_status: Mapped[str] = mapped_column(String(24), nullable=False, default="NONE")  # NONE | PARTIAL | COMPLETED
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    refunded_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, default=Decimal("0.00"))
    currency_code: Mapped[str] = mapped_column(String(3), nullable=False, default="EUR")
    transaction_reference: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    collected_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    settled_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class SubscriptionPlan(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Commercial plan foundation (EUR) — no fake billing gateway."""
    __tablename__ = "subscription_plans"

    code: Mapped[str] = mapped_column(String(48), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    monthly_price_eur: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    max_products: Mapped[int] = mapped_column(Integer, nullable=False, default=500)
    max_monthly_orders: Mapped[int] = mapped_column(Integer, nullable=False, default=1000)
    max_pos_devices: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    max_storage_mb: Mapped[int] = mapped_column(Integer, nullable=False, default=1024)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class MerchantSubscription(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "merchant_subscriptions"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    plan_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("subscription_plans.id", ondelete="RESTRICT"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="ACTIVE")  # TRIAL | ACTIVE | SUSPENDED
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ends_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
