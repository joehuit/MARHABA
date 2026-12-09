from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, Header, Query, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_owned_store_or_404, get_tenant_context, require_merchant_role
from app.core.config import get_settings
from app.core.database import apply_rls_context, get_db
from app.core.exceptions import AppError
from app.core.security import generate_opaque_token, hash_opaque_token
from app.models import (
    AuditLog,
    Customer,
    InventorySnapshot,
    Order,
    PaymentLedgerEntry,
    Product,
    ShippingZone,
    SyncDevice,
)
from app.schemas.commerce import (
    CheckoutRequest,
    ConfirmPaymentRequest,
    CustomerResponse,
    DeviceRegisterRequest,
    DeviceResponse,
    OrderResponse,
    OrderTransitionRequest,
    PaymentLedgerResponse,
    RefundPaymentRequest,
    ShippingZoneCreateRequest,
    ShippingZoneResponse,
)
from app.services.audit_service import write_audit_log
from app.services.order_service import create_storefront_order, serialize_order, serialize_payment, transition_order
from app.services.store_service import resolve_public_store_by_slug_or_host

router = APIRouter(tags=["Orders, Payments, Shipping, Customers & Devices"])


def _serialize_zone(z: ShippingZone) -> ShippingZoneResponse:
    return ShippingZoneResponse(
        id=z.id,
        store_id=z.store_id,
        name=z.name,
        country_code=z.country_code,
        postal_prefix=z.postal_prefix,
        price_amount=f"{z.price_amount:.2f}",
        free_over_amount=f"{z.free_over_amount:.2f}" if z.free_over_amount is not None else None,
        estimated_days=z.estimated_days,
        is_pickup=z.is_pickup,
        is_active=z.is_active,
    )


# --- Manual German Shipping Zones (OQ-06) ---

@router.get("/stores/{store_id}/shipping-zones", response_model=List[ShippingZoneResponse])
def list_shipping_zones(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    rows = db.query(ShippingZone).filter(ShippingZone.store_id == store.id).order_by(ShippingZone.price_amount.asc()).all()
    return [_serialize_zone(z) for z in rows]


@router.post("/stores/{store_id}/shipping-zones", response_model=ShippingZoneResponse, status_code=201)
def create_shipping_zone(
    store_id: uuid.UUID,
    req: ShippingZoneCreateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    zone = ShippingZone(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        name=req.name.strip(),
        country_code="DE",
        postal_prefix=req.postal_prefix,
        price_amount=req.price_amount.quantize(Decimal("0.01")),
        free_over_amount=req.free_over_amount.quantize(Decimal("0.01")) if req.free_over_amount is not None else None,
        estimated_days=req.estimated_days,
        is_pickup=req.is_pickup,
        is_active=req.is_active,
    )
    db.add(zone)
    db.commit()
    db.refresh(zone)
    return _serialize_zone(zone)


@router.delete("/stores/{store_id}/shipping-zones/{zone_id}", status_code=204)
def delete_shipping_zone(
    store_id: uuid.UUID,
    zone_id: uuid.UUID,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    zone = db.query(ShippingZone).filter(ShippingZone.id == zone_id, ShippingZone.store_id == store.id).first()
    if zone is None:
        raise AppError("SHIPPING_ZONE_NOT_FOUND", "Shipping zone not found.", status_code=404)
    db.delete(zone)
    db.commit()
    return None


@router.get("/storefront/shipping-zones", response_model=List[ShippingZoneResponse])
def storefront_shipping_zones(
    slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    rows = (
        db.query(ShippingZone)
        .filter(ShippingZone.store_id == store.id, ShippingZone.is_active.is_(True))
        .order_by(ShippingZone.price_amount.asc())
        .all()
    )
    return [_serialize_zone(z) for z in rows]


# --- Storefront Checkout & Order Tracking ---

@router.post("/storefront/orders", response_model=OrderResponse, status_code=201)
def storefront_checkout(
    req: CheckoutRequest,
    request: Request,
    slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    idempotency_key: Optional[str] = Header(None, alias="Idempotency-Key"),
    db: Session = Depends(get_db),
):
    if not idempotency_key or len(idempotency_key.strip()) < 8:
        raise AppError("IDEMPOTENCY_KEY_REQUIRED", "A unique Idempotency-Key header (min 8 chars) is required.", status_code=400)
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    ip = request.client.host if request.client else "127.0.0.1"
    rid = getattr(request.state, "request_id", "")
    order = create_storefront_order(
        db=db,
        store=store,
        req=req,
        idempotency_key=idempotency_key.strip(),
        ip_address=ip,
        request_id=rid,
    )
    return serialize_order(db, order)


@router.get("/storefront/orders/{order_number}/track", response_model=OrderResponse)
def track_storefront_order(
    order_number: str,
    token: str = Query(..., min_length=8),
    slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    order = (
        db.query(Order)
        .filter(
            Order.store_id == store.id,
            Order.order_number == order_number.strip(),
            Order.tracking_token == token.strip(),
        )
        .first()
    )
    if order is None:
        raise AppError("ORDER_NOT_FOUND", "Order not found or invalid tracking token.", status_code=404)
    return serialize_order(db, order)


# --- Merchant Order Management ---

@router.get("/stores/{store_id}/orders", response_model=List[OrderResponse])
def list_store_orders(
    store_id: uuid.UUID,
    status_filter: Optional[str] = Query(None, alias="status"),
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    q = db.query(Order).filter(Order.store_id == store.id, Order.merchant_id == ctx.merchant_id)
    if status_filter:
        q = q.filter(Order.status == status_filter)
    rows = q.order_by(Order.created_at.desc()).all()
    return [serialize_order(db, o) for o in rows]


@router.get("/stores/{store_id}/orders/{order_id}", response_model=OrderResponse)
def get_store_order(
    store_id: uuid.UUID,
    order_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    order = (
        db.query(Order)
        .filter(Order.id == order_id, Order.store_id == store.id, Order.merchant_id == ctx.merchant_id)
        .first()
    )
    if order is None:
        raise AppError("ORDER_NOT_FOUND", "Order not found.", status_code=404)
    return serialize_order(db, order)


@router.post("/stores/{store_id}/orders/{order_id}/transition", response_model=OrderResponse)
def transition_store_order(
    store_id: uuid.UUID,
    order_id: uuid.UUID,
    req: OrderTransitionRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin", "staff")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    order = (
        db.query(Order)
        .filter(Order.id == order_id, Order.store_id == store.id, Order.merchant_id == ctx.merchant_id)
        .first()
    )
    if order is None:
        raise AppError("ORDER_NOT_FOUND", "Order not found.", status_code=404)
    updated = transition_order(
        db=db,
        order=order,
        req=req,
        actor_user_id=ctx.user.id,
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    return serialize_order(db, updated)


# --- Cloud Payment & Settlement Ledger (OQ-04) ---

@router.get("/stores/{store_id}/payments", response_model=List[PaymentLedgerResponse])
def list_store_payments(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    rows = (
        db.query(PaymentLedgerEntry)
        .filter(PaymentLedgerEntry.store_id == store.id, PaymentLedgerEntry.merchant_id == ctx.merchant_id)
        .order_by(PaymentLedgerEntry.created_at.desc())
        .all()
    )
    return [serialize_payment(p) for p in rows]


@router.post("/stores/{store_id}/payments/{payment_id}/confirm-bank-transfer", response_model=PaymentLedgerResponse)
def confirm_bank_transfer(
    store_id: uuid.UUID,
    payment_id: uuid.UUID,
    req: ConfirmPaymentRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    p = (
        db.query(PaymentLedgerEntry)
        .filter(
            PaymentLedgerEntry.id == payment_id,
            PaymentLedgerEntry.store_id == store.id,
            PaymentLedgerEntry.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if p is None:
        raise AppError("PAYMENT_NOT_FOUND", "Payment ledger entry not found.", status_code=404)
    if p.payment_method != "bank_transfer":
        raise AppError("INVALID_PAYMENT_METHOD", "This entry is not a bank transfer.", status_code=409)
    if p.payment_status == "PAID":
        return serialize_payment(p)

    now = datetime.now(timezone.utc)
    p.payment_status = "PAID"
    p.collection_channel = "BANK_TRANSFER"
    p.settlement_status = "SETTLED"
    p.transaction_reference = req.transaction_reference
    p.collected_at = now
    p.settled_at = now
    db.query(Order).filter(Order.id == p.order_id).update({"payment_status": "PAID"})
    write_audit_log(
        db,
        action="BANK_TRANSFER_CONFIRMED",
        entity_type="payment",
        entity_id=str(p.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"amount_eur": str(p.amount), "ref": req.transaction_reference},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(p)
    return serialize_payment(p)


@router.post("/stores/{store_id}/payments/{payment_id}/confirm-cod-collection", response_model=PaymentLedgerResponse)
def confirm_cod_collection(
    store_id: uuid.UUID,
    payment_id: uuid.UUID,
    req: ConfirmPaymentRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin", "staff")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    p = (
        db.query(PaymentLedgerEntry)
        .filter(
            PaymentLedgerEntry.id == payment_id,
            PaymentLedgerEntry.store_id == store.id,
            PaymentLedgerEntry.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if p is None:
        raise AppError("PAYMENT_NOT_FOUND", "Payment ledger entry not found.", status_code=404)
    if p.payment_method != "cod":
        raise AppError("INVALID_PAYMENT_METHOD", "This entry is not a COD payment.", status_code=409)
    if p.payment_status == "PAID":
        return serialize_payment(p)

    now = datetime.now(timezone.utc)
    p.payment_status = "PAID"
    if req.collection_channel:
        p.collection_channel = req.collection_channel
    p.settlement_status = "SETTLED"
    p.transaction_reference = req.transaction_reference
    p.collected_at = now
    p.settled_at = now
    db.query(Order).filter(Order.id == p.order_id).update({"payment_status": "PAID"})
    write_audit_log(
        db,
        action="COD_COLLECTION_CONFIRMED",
        entity_type="payment",
        entity_id=str(p.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"amount_eur": str(p.amount), "channel": p.collection_channel},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(p)
    return serialize_payment(p)


@router.post("/stores/{store_id}/payments/{payment_id}/refund", response_model=PaymentLedgerResponse)
def refund_payment(
    store_id: uuid.UUID,
    payment_id: uuid.UUID,
    req: RefundPaymentRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    p = (
        db.query(PaymentLedgerEntry)
        .filter(
            PaymentLedgerEntry.id == payment_id,
            PaymentLedgerEntry.store_id == store.id,
            PaymentLedgerEntry.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if p is None:
        raise AppError("PAYMENT_NOT_FOUND", "Payment ledger entry not found.", status_code=404)
    if p.payment_status not in ("PAID", "PARTIALLY_REFUNDED"):
        raise AppError("REFUND_NOT_ALLOWED", "Only paid entries can be refunded.", status_code=409)
    if p.refunded_amount + req.amount > p.amount:
        raise AppError("REFUND_EXCEEDS_PAID", "Refund amount exceeds original paid amount.", status_code=422)

    p.refunded_amount = (p.refunded_amount + req.amount).quantize(Decimal("0.01"))
    if p.refunded_amount >= p.amount:
        p.refund_status = "COMPLETED"
        p.payment_status = "REFUNDED"
    else:
        p.refund_status = "PARTIAL"
        p.payment_status = "PARTIALLY_REFUNDED"
    db.query(Order).filter(Order.id == p.order_id).update({"payment_status": p.payment_status})
    write_audit_log(
        db,
        action="PAYMENT_REFUNDED",
        entity_type="payment",
        entity_id=str(p.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"refund_amount_eur": str(req.amount), "reason": req.reason},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(p)
    return serialize_payment(p)


@router.get("/stores/{store_id}/reports/financial-reconciliation")
def financial_reconciliation(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    orders = db.query(Order).filter(Order.store_id == store.id).all()
    payments = db.query(PaymentLedgerEntry).filter(PaymentLedgerEntry.store_id == store.id).all()

    dispatched_sales = sum((o.total_amount for o in orders if o.sale_converted_at is not None), Decimal("0.00"))
    collected_total = sum((p.amount for p in payments if p.payment_status in ("PAID", "PARTIALLY_REFUNDED")), Decimal("0.00"))
    pending_cod = sum((p.amount for p in payments if p.payment_method == "cod" and p.payment_status == "AWAITING_COLLECTION"), Decimal("0.00"))
    pending_bank = sum((p.amount for p in payments if p.payment_method == "bank_transfer" and p.payment_status == "PENDING"), Decimal("0.00"))
    external_prepaid = sum((p.amount for p in payments if p.collection_channel == "BANK_TRANSFER" and p.payment_status == "PAID"), Decimal("0.00"))
    refunds_total = sum((p.refunded_amount for p in payments), Decimal("0.00"))

    return {
        "store_id": str(store.id),
        "currency": "EUR",
        "dispatched_sales_eur": f"{dispatched_sales:.2f}",
        "collected_payments_eur": f"{collected_total:.2f}",
        "pending_cod_collections_eur": f"{pending_cod:.2f}",
        "pending_bank_transfers_eur": f"{pending_bank:.2f}",
        "external_prepaid_settlements_eur": f"{external_prepaid:.2f}",
        "refunds_total_eur": f"{refunds_total:.2f}",
    }


# --- Customers Directory & Overview KPIs ---

@router.get("/stores/{store_id}/customers", response_model=List[CustomerResponse])
def list_store_customers(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    customers = (
        db.query(Customer)
        .filter(Customer.store_id == store.id, Customer.merchant_id == ctx.merchant_id)
        .order_by(Customer.created_at.desc())
        .all()
    )
    result: List[CustomerResponse] = []
    for c in customers:
        orders = db.query(Order).filter(Order.customer_id == c.id, Order.store_id == store.id).all()
        spent = sum((o.total_amount for o in orders if o.status not in ("CANCELLED", "REJECTED")), Decimal("0.00"))
        result.append(
            CustomerResponse(
                id=c.id,
                store_id=c.store_id,
                full_name=c.full_name,
                email=c.email,
                phone=c.phone,
                default_address_json=c.default_address_json or {},
                order_count=len(orders),
                total_spent_eur=f"{spent:.2f}",
                created_at=c.created_at,
            )
        )
    return result


@router.get("/stores/{store_id}/overview")
def store_overview(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    orders = db.query(Order).filter(Order.store_id == store.id).all()
    products_count = db.query(func.count(Product.id)).filter(Product.store_id == store.id, Product.is_active_pos.is_(True)).scalar() or 0
    published_count = (
        db.query(func.count(Product.id))
        .filter(Product.store_id == store.id, Product.is_active_pos.is_(True), Product.is_published_online.is_(True))
        .scalar()
        or 0
    )
    customers_count = db.query(func.count(Customer.id)).filter(Customer.store_id == store.id).scalar() or 0
    invs = db.query(InventorySnapshot).filter(InventorySnapshot.store_id == store.id).all()
    low_stock_count = sum(1 for i in invs if i.available_online_stock <= Decimal("5.000"))
    devices = db.query(SyncDevice).filter(SyncDevice.store_id == store.id, SyncDevice.status == "ACTIVE").all()
    recent_logs = (
        db.query(AuditLog)
        .filter(AuditLog.merchant_id == ctx.merchant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(8)
        .all()
    )

    gross_order_volume = sum((o.total_amount for o in orders if o.status not in ("CANCELLED", "REJECTED")), Decimal("0.00"))
    dispatched_revenue = sum((o.total_amount for o in orders if o.sale_converted_at is not None), Decimal("0.00"))
    pending_orders = sum(1 for o in orders if o.status in ("NEW", "RECEIVED_BY_POS", "ACCEPTED", "PROCESSING", "READY_FOR_SHIPPING"))

    return {
        "store_id": str(store.id),
        "store_name": store.display_name,
        "slug": store.slug,
        "local_url": f"http://{store.slug}.localhost:3000",
        "currency": "EUR",
        "status": store.status,
        "is_public": store.is_public,
        "kpis": {
            "total_orders": len(orders),
            "pending_orders": pending_orders,
            "gross_order_volume_eur": f"{gross_order_volume:.2f}",
            "dispatched_revenue_eur": f"{dispatched_revenue:.2f}",
            "total_products": products_count,
            "published_products": published_count,
            "low_stock_products": low_stock_count,
            "total_customers": customers_count,
        },
        "pos_sync": {
            "active_devices": len(devices),
            "max_primary_devices_wave1": get_settings().max_primary_pos_devices_per_store,
            "last_pos_sync_at": store.last_pos_sync_at.isoformat() if store.last_pos_sync_at else None,
            "integration_status": "CONTRACT_READY_NOT_CONNECTED",
        },
        "recent_activity": [
            {
                "id": str(l.id),
                "action": l.action,
                "entity_type": l.entity_type,
                "created_at": l.created_at.isoformat(),
            }
            for l in recent_logs
        ],
    }


# --- POS Device Registry (OQ-05: 1 Active Primary Device per Store in Wave 1) ---

@router.get("/stores/{store_id}/devices", response_model=List[DeviceResponse])
def list_store_devices(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    rows = db.query(SyncDevice).filter(SyncDevice.store_id == store.id).order_by(SyncDevice.created_at.desc()).all()
    return [DeviceResponse.model_validate(d, from_attributes=True) for d in rows]


@router.post("/stores/{store_id}/devices", response_model=DeviceResponse, status_code=201)
def register_pos_device(
    store_id: uuid.UUID,
    req: DeviceRegisterRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    active_count = (
        db.query(SyncDevice)
        .filter(SyncDevice.store_id == store.id, SyncDevice.status == "ACTIVE", SyncDevice.is_primary.is_(True))
        .count()
    )
    if active_count >= get_settings().max_primary_pos_devices_per_store:
        raise AppError(
            "DEVICE_LIMIT_EXCEEDED",
            "Wave 1 permits 1 active primary POS device per store. Revoke the existing device first.",
            status_code=409,
        )

    raw_token = generate_opaque_token(36)
    device = SyncDevice(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        device_name=req.device_name.strip(),
        pos_machine_id=req.pos_machine_id.strip().upper(),
        token_hash=hash_opaque_token(raw_token),
        is_primary=True,
        status="ACTIVE",
        pos_app_version=req.pos_app_version,
    )
    db.add(device)
    db.flush()
    write_audit_log(
        db,
        action="POS_DEVICE_REGISTERED",
        entity_type="sync_device",
        entity_id=str(device.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"pos_machine_id": device.pos_machine_id},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(device)
    resp = DeviceResponse.model_validate(device, from_attributes=True)
    resp.device_token = raw_token  # Shown once upon registration
    return resp


@router.post("/stores/{store_id}/devices/{device_id}/revoke", response_model=DeviceResponse)
def revoke_pos_device(
    store_id: uuid.UUID,
    device_id: uuid.UUID,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    device = db.query(SyncDevice).filter(SyncDevice.id == device_id, SyncDevice.store_id == store.id).first()
    if device is None:
        raise AppError("DEVICE_NOT_FOUND", "POS device not found.", status_code=404)
    device.status = "REVOKED"
    device.revoked_at = datetime.now(timezone.utc)
    write_audit_log(
        db,
        action="POS_DEVICE_REVOKED",
        entity_type="sync_device",
        entity_id=str(device.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"pos_machine_id": device.pos_machine_id},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(device)
    return DeviceResponse.model_validate(device, from_attributes=True)
