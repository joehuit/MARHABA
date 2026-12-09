from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
import secrets
from typing import Dict, List, Optional, Set, Tuple
import uuid
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import (
    Customer,
    InventorySnapshot,
    Order,
    OrderItem,
    OrderStatusHistory,
    PaymentLedgerEntry,
    Product,
    ShippingZone,
    StockReservation,
    Store,
)
from app.schemas.commerce import (
    CheckoutRequest,
    OrderHistoryResponse,
    OrderItemResponse,
    OrderResponse,
    OrderTransitionRequest,
    PaymentLedgerResponse,
)
from app.services.audit_service import write_audit_log


TWO_PLACES = Decimal("0.01")
HUNDRED = Decimal("100")

# Explicit 10-state machine (OQ-03)
VALID_ORDER_TRANSITIONS: Dict[str, Set[str]] = {
    "NEW": {"RECEIVED_BY_POS", "ACCEPTED", "REJECTED", "CANCELLED"},
    "RECEIVED_BY_POS": {"ACCEPTED", "REJECTED", "CANCELLED"},
    "ACCEPTED": {"PROCESSING", "READY_FOR_SHIPPING", "CANCELLED"},
    "PROCESSING": {"READY_FOR_SHIPPING", "CANCELLED"},
    "READY_FOR_SHIPPING": {"SHIPPED", "DELIVERED", "CANCELLED"},
    "SHIPPED": {"DELIVERED", "REFUNDED"},
    "DELIVERED": {"REFUNDED"},
    "CANCELLED": {"REFUNDED"},
    "REJECTED": {"REFUNDED"},
    "REFUNDED": set(),
}


def _r2(val: Decimal) -> Decimal:
    return val.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_line_vat(
    *,
    unit_price: Decimal,
    quantity: Decimal,
    tax_rate: Decimal,
    pricing_mode: str,
    tax_mode: str,
) -> Tuple[Decimal, Decimal, Decimal, Decimal]:
    """Exact Decimal German VAT calculation matching MARHABA POS tax_service.py."""
    eff_rate = Decimal("0.00") if tax_mode in ("KLEINUNTERNEHMER_19", "EXEMPT") else max(Decimal("0.00"), tax_rate)
    line_base = _r2(unit_price * quantity)

    if pricing_mode == "NETTO":
        net = line_base
        tax = _r2(net * eff_rate / HUNDRED)
        gross = _r2(net + tax)
    else:
        gross = line_base
        if eff_rate == Decimal("0.00"):
            net = gross
            tax = Decimal("0.00")
        else:
            net = _r2(gross / (Decimal("1") + eff_rate / HUNDRED))
            tax = _r2(gross - net)
    return eff_rate, net, tax, gross


def serialize_payment(p: PaymentLedgerEntry) -> PaymentLedgerResponse:
    return PaymentLedgerResponse(
        id=p.id,
        order_id=p.order_id,
        pos_sale_id=p.pos_sale_id,
        payment_method=p.payment_method,
        payment_provider=p.payment_provider,
        payment_status=p.payment_status,
        collection_channel=p.collection_channel,
        settlement_status=p.settlement_status,
        refund_status=p.refund_status,
        amount=f"{p.amount:.2f}",
        refunded_amount=f"{p.refunded_amount:.2f}",
        currency_code=p.currency_code,
        transaction_reference=p.transaction_reference,
        collected_at=p.collected_at,
        settled_at=p.settled_at,
        created_at=p.created_at,
    )


def serialize_order(db: Session, order: Order) -> OrderResponse:
    items = db.query(OrderItem).filter(OrderItem.order_id == order.id).all()
    history = (
        db.query(OrderStatusHistory)
        .filter(OrderStatusHistory.order_id == order.id)
        .order_by(OrderStatusHistory.created_at.asc())
        .all()
    )
    payments = (
        db.query(PaymentLedgerEntry)
        .filter(PaymentLedgerEntry.order_id == order.id)
        .order_by(PaymentLedgerEntry.created_at.asc())
        .all()
    )
    return OrderResponse(
        id=order.id,
        merchant_id=order.merchant_id,
        store_id=order.store_id,
        customer_id=order.customer_id,
        order_number=order.order_number,
        tracking_token=order.tracking_token,
        fulfillment_type=order.fulfillment_type,
        status=order.status,
        currency_code=order.currency_code,
        pricing_mode=order.pricing_mode,
        tax_mode=order.tax_mode,
        subtotal_amount=f"{order.subtotal_amount:.2f}",
        net_total_amount=f"{order.net_total_amount:.2f}",
        tax_amount=f"{order.tax_amount:.2f}",
        shipping_amount=f"{order.shipping_amount:.2f}",
        total_amount=f"{order.total_amount:.2f}",
        tax_breakdown_json=order.tax_breakdown_json or {},
        payment_method=order.payment_method,
        payment_status=order.payment_status,
        customer_name=order.customer_name,
        customer_email=order.customer_email,
        customer_phone=order.customer_phone,
        shipping_zone_name=order.shipping_zone_name,
        shipping_address_json=order.shipping_address_json or {},
        delivery_notes=order.delivery_notes,
        tracking_reference=order.tracking_reference,
        pos_sale_id=order.pos_sale_id,
        pos_invoice_number=order.pos_invoice_number,
        sale_converted_at=order.sale_converted_at,
        items=[
            OrderItemResponse(
                id=i.id,
                product_id=i.product_id,
                sku=i.sku,
                product_title=i.product_title,
                quantity=f"{i.quantity:.3f}",
                unit_price=f"{i.unit_price:.2f}",
                tax_rate=f"{i.tax_rate:.2f}",
                net_amount=f"{i.net_amount:.2f}",
                tax_amount=f"{i.tax_amount:.2f}",
                gross_amount=f"{i.gross_amount:.2f}",
            )
            for i in items
        ],
        history=[
            OrderHistoryResponse(
                id=h.id,
                from_status=h.from_status,
                to_status=h.to_status,
                actor_type=h.actor_type,
                reason=h.reason,
                created_at=h.created_at,
            )
            for h in history
        ],
        payments=[serialize_payment(p) for p in payments],
        created_at=order.created_at,
        updated_at=order.updated_at,
    )


def create_storefront_order(
    db: Session,
    *,
    store: Store,
    req: CheckoutRequest,
    idempotency_key: str,
    ip_address: str,
    request_id: str,
) -> Order:
    # 1. Idempotency check
    existing = (
        db.query(Order)
        .filter(Order.store_id == store.id, Order.idempotency_key == idempotency_key)
        .first()
    )
    if existing is not None:
        return existing

    # 2. Offline POS inventory freshness guard
    now = datetime.now(timezone.utc)
    if store.auto_pause_checkout_minutes and store.last_pos_sync_at:
        last_sync = store.last_pos_sync_at
        if last_sync.tzinfo is None:
            last_sync = last_sync.replace(tzinfo=timezone.utc)
        if (now - last_sync) > timedelta(minutes=store.auto_pause_checkout_minutes):
            raise AppError(
                "CHECKOUT_PAUSED_STALE_INVENTORY",
                "Online ordering is temporarily paused because store inventory is awaiting POS sync.",
                status_code=503,
            )

    if req.fulfillment_type == "SHIPPING" and req.shipping_address is None:
        raise AppError("SHIPPING_ADDRESS_REQUIRED", "A German delivery address is required for shipping.", status_code=422)

    # 3. Validate products, lock inventory snapshots & compute VAT
    computed_lines = []
    buckets: Dict[str, Dict[str, Decimal]] = {}
    total_net = Decimal("0.00")
    total_tax = Decimal("0.00")
    total_gross = Decimal("0.00")
    reservations_to_create: List[Tuple[InventorySnapshot, Product, Decimal]] = []

    is_pg = db.get_bind().dialect.name == "postgresql"

    for item_in in req.items:
        prod = (
            db.query(Product)
            .filter(
                Product.id == item_in.product_id,
                Product.store_id == store.id,
                Product.merchant_id == store.merchant_id,
                Product.is_published_online.is_(True),
                Product.is_active_pos.is_(True),
            )
            .first()
        )
        if prod is None:
            raise AppError("PRODUCT_UNAVAILABLE", f"Product {item_in.product_id} is not available.", status_code=404)

        inv_q = db.query(InventorySnapshot).filter(InventorySnapshot.product_id == prod.id)
        if is_pg:
            inv_q = inv_q.with_for_update()
        inv = inv_q.first()

        if prod.track_stock:
            if inv is None or inv.available_online_stock < item_in.quantity:
                avail = str(inv.available_online_stock) if inv else "0"
                raise AppError(
                    "INSUFFICIENT_ONLINE_STOCK",
                    f"Insufficient online stock for '{prod.online_title}'. Available: {avail}.",
                    status_code=409,
                    details={"product_id": str(prod.id), "available": avail},
                )
            reservations_to_create.append((inv, prod, item_in.quantity))

        unit_price = prod.promo_price_amount if prod.promo_price_amount is not None else prod.price_amount
        eff_rate, net, tax, gross = calculate_line_vat(
            unit_price=unit_price,
            quantity=item_in.quantity,
            tax_rate=prod.tax_rate,
            pricing_mode=store.pricing_mode,
            tax_mode=store.tax_mode,
        )
        total_net += net
        total_tax += tax
        total_gross += gross

        rate_key = f"{eff_rate:.2f}"
        if rate_key not in buckets:
            buckets[rate_key] = {"net": Decimal("0.00"), "tax": Decimal("0.00"), "gross": Decimal("0.00")}
        buckets[rate_key]["net"] += net
        buckets[rate_key]["tax"] += tax
        buckets[rate_key]["gross"] += gross

        computed_lines.append((prod, item_in.quantity, unit_price, eff_rate, net, tax, gross))

    # 4. Shipping calculation (Germany Wave 1 manual zones)
    shipping_amount = Decimal("0.00")
    shipping_zone_name = "Abholung im Geschäft" if req.fulfillment_type == "PICKUP" else "Standardversand (DE)"
    if req.shipping_zone_id:
        zone = (
            db.query(ShippingZone)
            .filter(
                ShippingZone.id == req.shipping_zone_id,
                ShippingZone.store_id == store.id,
                ShippingZone.is_active.is_(True),
            )
            .first()
        )
        if zone is None:
            raise AppError("SHIPPING_ZONE_NOT_FOUND", "Selected shipping zone is invalid.", status_code=404)
        shipping_zone_name = zone.name
        if not zone.is_pickup:
            if zone.free_over_amount is not None and total_gross >= zone.free_over_amount:
                shipping_amount = Decimal("0.00")
            else:
                shipping_amount = _r2(zone.price_amount)

    grand_total = _r2(total_gross + shipping_amount)

    # 5. Upsert store customer
    customer = None
    if req.customer_email:
        customer = (
            db.query(Customer)
            .filter(Customer.store_id == store.id, Customer.email == str(req.customer_email).lower())
            .first()
        )
    if customer is None:
        customer = (
            db.query(Customer)
            .filter(Customer.store_id == store.id, Customer.phone == req.customer_phone.strip())
            .first()
        )
    if customer is None:
        customer = Customer(
            merchant_id=store.merchant_id,
            store_id=store.id,
            full_name=req.customer_name.strip(),
            email=str(req.customer_email).lower() if req.customer_email else None,
            phone=req.customer_phone.strip(),
            default_address_json=req.shipping_address.model_dump() if req.shipping_address else {},
        )
        db.add(customer)
        db.flush()

    # 6. Create Order + Items + Reservations + Initial Payment Ledger Entry
    order_number = f"MRH-{now.strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"
    tracking_token = secrets.token_urlsafe(18)
    breakdown_serialized = {
        k: {"net": f"{_r2(v['net']):.2f}", "tax": f"{_r2(v['tax']):.2f}", "gross": f"{_r2(v['gross']):.2f}"}
        for k, v in buckets.items()
    }

    init_payment_status = "AWAITING_COLLECTION" if req.payment_method == "cod" else "PENDING"
    order = Order(
        merchant_id=store.merchant_id,
        store_id=store.id,
        customer_id=customer.id,
        order_number=order_number,
        tracking_token=tracking_token,
        idempotency_key=idempotency_key,
        fulfillment_type=req.fulfillment_type,
        status="NEW",
        currency_code="EUR",
        pricing_mode=store.pricing_mode,
        tax_mode=store.tax_mode,
        subtotal_amount=_r2(total_gross),
        net_total_amount=_r2(total_net),
        tax_amount=_r2(total_tax),
        shipping_amount=shipping_amount,
        total_amount=grand_total,
        tax_breakdown_json=breakdown_serialized,
        payment_method=req.payment_method,
        payment_status=init_payment_status,
        customer_name=req.customer_name.strip(),
        customer_email=str(req.customer_email).lower() if req.customer_email else None,
        customer_phone=req.customer_phone.strip(),
        shipping_zone_name=shipping_zone_name,
        shipping_address_json=req.shipping_address.model_dump() if req.shipping_address else {},
        delivery_notes=req.delivery_notes,
    )
    db.add(order)
    db.flush()

    for prod, qty, unit_price, eff_rate, net, tax, gross in computed_lines:
        db.add(
            OrderItem(
                merchant_id=store.merchant_id,
                store_id=store.id,
                order_id=order.id,
                product_id=prod.id,
                sku=prod.sku,
                product_title=prod.online_title,
                quantity=qty,
                unit_price=unit_price,
                tax_rate=eff_rate,
                net_amount=net,
                tax_amount=tax,
                gross_amount=gross,
            )
        )

    # Atomic stock reservation
    expires_at = now + timedelta(hours=24)
    for inv, prod, qty in reservations_to_create:
        inv.reserved_online_stock = inv.reserved_online_stock + qty
        inv.version += 1
        db.add(
            StockReservation(
                merchant_id=store.merchant_id,
                store_id=store.id,
                order_id=order.id,
                product_id=prod.id,
                quantity=qty,
                status="ACTIVE",
                expires_at=expires_at,
            )
        )

    # Initial Cloud Payment Ledger Entry (OQ-04)
    if req.payment_method == "bank_transfer":
        channel = "BANK_TRANSFER"
        provider = "manual_bank_transfer"
    else:
        channel = "IN_STORE_PICKUP_CASH" if req.fulfillment_type == "PICKUP" else "COURIER_COD"
        provider = "manual_cod"

    db.add(
        PaymentLedgerEntry(
            merchant_id=store.merchant_id,
            store_id=store.id,
            order_id=order.id,
            payment_method=req.payment_method,
            payment_provider=provider,
            payment_status=init_payment_status,
            collection_channel=channel,
            settlement_status="UNSETTLED",
            refund_status="NONE",
            amount=grand_total,
            currency_code="EUR",
        )
    )

    db.add(
        OrderStatusHistory(
            merchant_id=store.merchant_id,
            order_id=order.id,
            from_status=None,
            to_status="NEW",
            actor_type="CUSTOMER",
            reason="Online checkout submitted",
        )
    )
    write_audit_log(
        db,
        action="ORDER_CREATED",
        entity_type="order",
        entity_id=str(order.id),
        merchant_id=store.merchant_id,
        actor_type="CUSTOMER",
        details={"order_number": order_number, "total_eur": str(grand_total), "payment_method": req.payment_method},
        ip_address=ip_address,
        request_id=request_id,
    )
    db.commit()
    db.refresh(order)
    return order


def transition_order(
    db: Session,
    *,
    order: Order,
    req: OrderTransitionRequest,
    actor_user_id: uuid.UUID,
    ip_address: str,
    request_id: str,
) -> Order:
    # Idempotent replay of same target state
    if order.status == req.to_status:
        return order

    allowed = VALID_ORDER_TRANSITIONS.get(order.status, set())
    if req.to_status not in allowed:
        raise AppError(
            "INVALID_ORDER_TRANSITION",
            f"Cannot transition order from {order.status} to {req.to_status}.",
            status_code=409,
        )

    prev = order.status
    now = datetime.now(timezone.utc)
    order.status = req.to_status
    order.version += 1
    if req.tracking_reference is not None:
        order.tracking_reference = req.tracking_reference

    # Pre-dispatch cancellation / rejection -> release reservations WITHOUT creating POS sale (OQ-03)
    if req.to_status in ("CANCELLED", "REJECTED"):
        active_res = (
            db.query(StockReservation)
            .filter(StockReservation.order_id == order.id, StockReservation.status == "ACTIVE")
            .all()
        )
        for r in active_res:
            inv = db.query(InventorySnapshot).filter(InventorySnapshot.product_id == r.product_id).first()
            if inv:
                inv.reserved_online_stock = max(Decimal("0.000"), inv.reserved_online_stock - r.quantity)
                inv.version += 1
            r.status = "RELEASED"

    # Authoritative Dispatch (SHIPPED) or Pickup Handover (DELIVERED) Sale Conversion Event (OQ-03)
    is_conversion = (req.to_status == "SHIPPED" and order.fulfillment_type == "SHIPPING") or (
        req.to_status == "DELIVERED" and order.fulfillment_type == "PICKUP"
    )
    if is_conversion and order.sale_converted_at is None:
        order.sale_converted_at = now
        if req.pos_sale_id is not None:
            order.pos_sale_id = req.pos_sale_id
        if req.pos_invoice_number is not None:
            order.pos_invoice_number = req.pos_invoice_number
        active_res = (
            db.query(StockReservation)
            .filter(StockReservation.order_id == order.id, StockReservation.status == "ACTIVE")
            .all()
        )
        for r in active_res:
            inv = db.query(InventorySnapshot).filter(InventorySnapshot.product_id == r.product_id).first()
            if inv:
                inv.reserved_online_stock = max(Decimal("0.000"), inv.reserved_online_stock - r.quantity)
                inv.physical_stock = max(Decimal("0.000"), inv.physical_stock - r.quantity)
                inv.version += 1
            r.status = "CONSUMED"

        # Link POS sale ID onto payment ledger entry if provided
        if req.pos_sale_id is not None:
            db.query(PaymentLedgerEntry).filter(PaymentLedgerEntry.order_id == order.id).update(
                {"pos_sale_id": req.pos_sale_id}
            )

    db.add(
        OrderStatusHistory(
            merchant_id=order.merchant_id,
            order_id=order.id,
            from_status=prev,
            to_status=req.to_status,
            actor_type="MERCHANT_USER",
            actor_id=str(actor_user_id),
            reason=req.reason,
        )
    )
    write_audit_log(
        db,
        action="ORDER_STATUS_TRANSITIONED",
        entity_type="order",
        entity_id=str(order.id),
        merchant_id=order.merchant_id,
        actor_user_id=actor_user_id,
        details={"from": prev, "to": req.to_status, "sale_converted": order.sale_converted_at is not None},
        ip_address=ip_address,
        request_id=request_id,
    )
    db.commit()
    db.refresh(order)
    return order
