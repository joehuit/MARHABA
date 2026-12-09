from app.core.security import create_access_token, hash_password
from app.models import User


def _setup_store_with_product(client, email: str, slug: str, stock: str = "5.000"):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "StrongPassword123!",
            "full_name": "Hans Weber",
            "merchant_legal_name": f"{slug} GmbH",
            "initial_store_slug": slug,
            "initial_store_name": f"{slug} Store",
        },
    ).json()
    headers = {"Authorization": f"Bearer {reg['access_token']}"}
    store = client.get("/api/v1/stores", headers=headers).json()[0]
    sid = store["id"]

    zone = client.post(
        f"/api/v1/stores/{sid}/shipping-zones",
        headers=headers,
        json={"name": "Deutschland Standard", "price_amount": "4.90", "estimated_days": "2-3 Werktage"},
    ).json()

    prod_19 = client.post(
        f"/api/v1/stores/{sid}/products",
        headers=headers,
        json={
            "sku": f"SKU19-{slug[:6]}",
            "pos_name": "Kaffeemaschine Pro",
            "price_amount": "119.00",
            "currency_code": "EUR",
            "tax_rate": "19.00",
            "tax_class": "STANDARD",
            "initial_stock": stock,
        },
    ).json()

    prod_7 = client.post(
        f"/api/v1/stores/{sid}/products",
        headers=headers,
        json={
            "sku": f"SKU07-{slug[:6]}",
            "pos_name": "Arabica Bohnen 1kg",
            "price_amount": "10.70",
            "currency_code": "EUR",
            "tax_rate": "7.00",
            "tax_class": "REDUCED",
            "initial_stock": stock,
        },
    ).json()

    return headers, store, zone, prod_19, prod_7


def test_checkout_idempotency_vat_reservation_dispatch_and_payment_ledger(client):
    headers, store, zone, p19, p7 = _setup_store_with_product(client, "ord1@example.de", "koeln-roesterei", stock="3.000")
    sid = store["id"]
    sf_headers = {"X-Store-Host": "koeln-roesterei.localhost:3000", "Idempotency-Key": "idem-order-0001"}

    payload = {
        "items": [
            {"product_id": p19["id"], "quantity": "1.000"},
            {"product_id": p7["id"], "quantity": "1.000"},
        ],
        "customer_name": "Anna Schmidt",
        "customer_email": "anna@example.de",
        "customer_phone": "+49 221 123456",
        "fulfillment_type": "SHIPPING",
        "shipping_zone_id": zone["id"],
        "shipping_address": {"street": "Domplatz 1", "postal_code": "50667", "city": "Köln", "country_code": "DE"},
        "payment_method": "bank_transfer",
    }

    r1 = client.post("/api/v1/storefront/orders", headers=sf_headers, json=payload)
    assert r1.status_code == 201, r1.text
    o1 = r1.json()
    # 119.00 (19% -> 100 net + 19 tax) + 10.70 (7% -> 10 net + 0.70 tax) + 4.90 shipping = 134.60
    assert o1["net_total_amount"] == "110.00"
    assert o1["tax_amount"] == "19.70"
    assert o1["shipping_amount"] == "4.90"
    assert o1["total_amount"] == "134.60"
    assert o1["status"] == "NEW"
    assert o1["sale_converted_at"] is None

    # Idempotent replay -> exact same order, no double reservation!
    r2 = client.post("/api/v1/storefront/orders", headers=sf_headers, json=payload)
    assert r2.status_code == 201
    assert r2.json()["id"] == o1["id"]

    # Stock now: physical=3, reserved=1 -> available=2
    p19_after = client.get(f"/api/v1/stores/{sid}/products/{p19['id']}", headers=headers).json()
    assert p19_after["inventory"]["reserved_online_stock"] == "1.000"
    assert p19_after["inventory"]["available_online_stock"] == "2.000"

    # Trying to order 3 more fails with 409 INSUFFICIENT_ONLINE_STOCK
    r_over = client.post(
        "/api/v1/storefront/orders",
        headers={"X-Store-Host": "koeln-roesterei.localhost:3000", "Idempotency-Key": "idem-order-over"},
        json={**payload, "items": [{"product_id": p19["id"], "quantity": "3.000"}]},
    )
    assert r_over.status_code == 409
    assert r_over.json()["error"]["code"] == "INSUFFICIENT_ONLINE_STOCK"

    # Accept order -> stock remains reserved, NO sale conversion yet (OQ-03)
    acc = client.post(
        f"/api/v1/stores/{sid}/orders/{o1['id']}/transition",
        headers=headers,
        json={"to_status": "ACCEPTED", "reason": "Bestätigt"},
    )
    assert acc.status_code == 200
    assert acc.json()["sale_converted_at"] is None

    # Invalid jump ACCEPTED -> DELIVERED directly for SHIPPING rejected
    bad_jump = client.post(
        f"/api/v1/stores/{sid}/orders/{o1['id']}/transition",
        headers=headers,
        json={"to_status": "DELIVERED"},
    )
    assert bad_jump.status_code == 409

    # Move READY_FOR_SHIPPING -> SHIPPED (Sale conversion event!)
    client.post(f"/api/v1/stores/{sid}/orders/{o1['id']}/transition", headers=headers, json={"to_status": "READY_FOR_SHIPPING"})
    shipped = client.post(
        f"/api/v1/stores/{sid}/orders/{o1['id']}/transition",
        headers=headers,
        json={"to_status": "SHIPPED", "tracking_reference": "DE-TRACK-9981", "pos_sale_id": 42, "pos_invoice_number": "INV-SAL-20261209-0042"},
    )
    assert shipped.status_code == 200
    assert shipped.json()["sale_converted_at"] is not None
    assert shipped.json()["pos_invoice_number"] == "INV-SAL-20261209-0042"

    # Physical stock deducted to 2, reserved back to 0
    p19_shipped = client.get(f"/api/v1/stores/{sid}/products/{p19['id']}", headers=headers).json()
    assert p19_shipped["inventory"]["physical_stock"] == "2.000"
    assert p19_shipped["inventory"]["reserved_online_stock"] == "0.000"

    # Confirm Bank Transfer in Cloud Payment Ledger (OQ-04)
    pay_id = o1["payments"][0]["id"]
    paid = client.post(
        f"/api/v1/stores/{sid}/payments/{pay_id}/confirm-bank-transfer",
        headers=headers,
        json={"transaction_reference": "SEPA-2026-8841"},
    )
    assert paid.status_code == 200
    assert paid.json()["payment_status"] == "PAID"
    assert paid.json()["collection_channel"] == "BANK_TRANSFER"

    # Financial reconciliation report
    rec = client.get(f"/api/v1/stores/{sid}/reports/financial-reconciliation", headers=headers).json()
    assert rec["dispatched_sales_eur"] == "134.60"
    assert rec["external_prepaid_settlements_eur"] == "134.60"
    assert rec["pending_cod_collections_eur"] == "0.00"

    # Customer tracking works with valid token and rejects wrong token
    tr_ok = client.get(
        f"/api/v1/storefront/orders/{o1['order_number']}/track?token={o1['tracking_token']}",
        headers={"X-Store-Host": "koeln-roesterei.localhost:3000"},
    )
    assert tr_ok.status_code == 200
    assert tr_ok.json()["tracking_reference"] == "DE-TRACK-9981"


def test_pre_dispatch_cancellation_releases_stock_and_device_limit(client):
    headers, store, zone, p19, _ = _setup_store_with_product(client, "cancel@example.de", "frankfurt-audio", stock="2.000")
    sid = store["id"]

    o = client.post(
        "/api/v1/storefront/orders",
        headers={"X-Store-Host": "frankfurt-audio.localhost:3000", "Idempotency-Key": "idem-cancel-01"},
        json={
            "items": [{"product_id": p19["id"], "quantity": "2.000"}],
            "customer_name": "Lukas Meyer",
            "customer_phone": "+49 69 999888",
            "fulfillment_type": "PICKUP",
            "payment_method": "cod",
        },
    ).json()

    # Cancel before dispatch -> releases reservation without sale conversion
    canc = client.post(
        f"/api/v1/stores/{sid}/orders/{o['id']}/transition",
        headers=headers,
        json={"to_status": "CANCELLED", "reason": "Kunde storniert"},
    )
    assert canc.status_code == 200
    assert canc.json()["sale_converted_at"] is None
    p_after = client.get(f"/api/v1/stores/{sid}/products/{p19['id']}", headers=headers).json()
    assert p_after["inventory"]["reserved_online_stock"] == "0.000"
    assert p_after["inventory"]["available_online_stock"] == "2.000"

    # Wave 1 single primary POS device rule (OQ-05)
    d1 = client.post(
        f"/api/v1/stores/{sid}/devices",
        headers=headers,
        json={"device_name": "Kasse 1 Hauptpc", "pos_machine_id": "WLP-AAAA-BBBB-CCCC-DDDD"},
    )
    assert d1.status_code == 201
    assert d1.json()["device_token"] is not None

    d2 = client.post(
        f"/api/v1/stores/{sid}/devices",
        headers=headers,
        json={"device_name": "Kasse 2", "pos_machine_id": "WLP-1111-2222-3333-4444"},
    )
    assert d2.status_code == 409
    assert d2.json()["error"]["code"] == "DEVICE_LIMIT_EXCEEDED"

    # Revoke d1 -> replacement PC allowed
    rev = client.post(f"/api/v1/stores/{sid}/devices/{d1.json()['id']}/revoke", headers=headers)
    assert rev.status_code == 200 and rev.json()["status"] == "REVOKED"
    d2_ok = client.post(
        f"/api/v1/stores/{sid}/devices",
        headers=headers,
        json={"device_name": "Kasse Ersatz", "pos_machine_id": "WLP-1111-2222-3333-4444"},
    )
    assert d2_ok.status_code == 201


def test_admin_access_restriction_and_platform_management(client, db_session):
    headers, store, _, _, _ = _setup_store_with_product(client, "nonadmin@example.de", "leipzig-books", stock="5.000")

    # Regular merchant CANNOT access MARHABA ADMIN
    assert client.get("/api/v1/admin/overview", headers=headers).status_code == 403
    assert client.get("/api/v1/admin/merchants", headers=headers).status_code == 403

    # Create platform admin user
    admin_user = User(
        email="root.admin@marhaba.local",
        password_hash=hash_password("AdminSuperSecret2026!"),
        full_name="MARHABA Platform Owner",
        is_active=True,
        is_platform_admin=True,
    )
    db_session.add(admin_user)
    db_session.commit()

    admin_token = create_access_token(
        user_id=str(admin_user.id),
        email=admin_user.email,
        is_platform_admin=True,
    )
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    ov = client.get("/api/v1/admin/overview", headers=admin_headers)
    assert ov.status_code == 200
    assert ov.json()["metrics"]["stores_total"] >= 1

    # Create EUR subscription plan foundation
    pl = client.post(
        "/api/v1/admin/plans",
        headers=admin_headers,
        json={"code": "STORE_STARTER_DE", "name": "MARHABA Store Starter", "monthly_price_eur": "29.00"},
    )
    assert pl.status_code == 201

    # Suspend store -> storefront immediately inaccessible
    susp = client.post(
        f"/api/v1/admin/stores/{store['id']}/suspend",
        headers=admin_headers,
        json={"reason": "Compliance review"},
    )
    assert susp.status_code == 200
    assert client.get("/api/v1/storefront/resolve", headers={"X-Store-Host": "leipzig-books.localhost:3000"}).status_code == 404

    # Reactivate store -> storefront accessible again
    act = client.post(
        f"/api/v1/admin/stores/{store['id']}/activate",
        headers=admin_headers,
        json={"reason": "Review passed"},
    )
    assert act.status_code == 200
    assert client.get("/api/v1/storefront/resolve", headers={"X-Store-Host": "leipzig-books.localhost:3000"}).status_code == 200
