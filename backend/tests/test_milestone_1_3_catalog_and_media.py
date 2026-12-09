import io
from PIL import Image


def _make_png_bytes() -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (16, 16), color=(35, 66, 146))
    img.save(buf, format="PNG")
    return buf.getvalue()


def _setup_merchant_and_store(client, email: str, slug: str, name: str):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "StrongPassword123!",
            "full_name": "Erika Mustermann",
            "merchant_legal_name": name,
            "initial_store_slug": slug,
            "initial_store_name": name,
        },
    ).json()
    headers = {"Authorization": f"Bearer {reg['access_token']}"}
    store = client.get("/api/v1/stores", headers=headers).json()[0]
    return headers, store


def test_catalog_crud_vat_validation_and_media_upload(client):
    headers, store = _setup_merchant_and_store(client, "cat1@example.de", "stuttgart-deli", "Stuttgart Deli GmbH")
    sid = store["id"]

    # Create category
    cat = client.post(
        f"/api/v1/stores/{sid}/categories",
        headers=headers,
        json={"name": "Feinkost & Gebäck", "sort_order": 1},
    )
    assert cat.status_code == 201
    cat_id = cat.json()["id"]

    # Non-EUR currency rejected
    bad_curr = client.post(
        f"/api/v1/stores/{sid}/products",
        headers=headers,
        json={
            "sku": "BAD-USD",
            "pos_name": "Invalid Currency Item",
            "price_amount": "10.00",
            "currency_code": "USD",
            "tax_rate": "19.00",
            "tax_class": "STANDARD",
        },
    )
    assert bad_curr.status_code == 422

    # Invalid German VAT rate rejected
    bad_vat = client.post(
        f"/api/v1/stores/{sid}/products",
        headers=headers,
        json={
            "sku": "BAD-VAT",
            "pos_name": "Invalid VAT Item",
            "price_amount": "10.00",
            "currency_code": "EUR",
            "tax_rate": "15.00",
            "tax_class": "STANDARD",
        },
    )
    assert bad_vat.status_code == 422

    # Valid reduced 7% German VAT product
    prod = client.post(
        f"/api/v1/stores/{sid}/products",
        headers=headers,
        json={
            "sku": "DELI-007",
            "pos_name": "Bio Olivenöl 500ml",
            "online_title": "Bio Olivenöl Extra Vergine 500ml",
            "category_id": cat_id,
            "price_amount": "14.90",
            "currency_code": "EUR",
            "tax_rate": "7.00",
            "tax_class": "REDUCED",
            "initial_stock": "20.000",
            "safety_stock": "2.000",
            "max_online_allocation": "10.000",
        },
    )
    assert prod.status_code == 201, prod.text
    p_data = prod.json()
    pid = p_data["id"]
    assert p_data["price_amount"] == "14.90"
    assert p_data["tax_rate"] == "7.00"
    assert p_data["inventory"]["available_online_stock"] == "10.000"

    # Upload real PNG image
    up = client.post(
        f"/api/v1/stores/{sid}/products/{pid}/images",
        headers=headers,
        files={"file": ("oil.png", _make_png_bytes(), "image/png")},
        data={"alt_text": "Bio Olivenöl Flasche", "is_primary": "true"},
    )
    assert up.status_code == 201, up.text
    img_url = up.json()["url"]
    assert up.json()["storage_key"].startswith(f"tenants/{store['merchant_id']}/stores/{sid}/products/")

    # Serve registered media
    media_resp = client.get(img_url)
    assert media_resp.status_code == 200
    assert media_resp.headers["content-type"] == "image/png"

    # Reject non-image / spoofed upload
    bad_up = client.post(
        f"/api/v1/stores/{sid}/products/{pid}/images",
        headers=headers,
        files={"file": ("shell.png", b"not-an-image", "image/png")},
    )
    assert bad_up.status_code == 422

    # Path traversal blocked on media endpoint
    trav = client.get("/api/v1/media/tenants/../../etc/passwd")
    assert trav.status_code in (400, 404)


def test_cross_tenant_catalog_and_storefront_isolation(client):
    h_a, s_a = _setup_merchant_and_store(client, "iso.a@example.de", "shop-alpha-de", "Alpha GmbH")
    h_b, s_b = _setup_merchant_and_store(client, "iso.b@example.de", "shop-beta-de", "Beta GmbH")

    p_b = client.post(
        f"/api/v1/stores/{s_b['id']}/products",
        headers=h_b,
        json={
            "sku": "BETA-1",
            "pos_name": "Beta Exclusive",
            "price_amount": "99.00",
            "currency_code": "EUR",
            "tax_rate": "19.00",
            "tax_class": "STANDARD",
            "initial_stock": "5.000",
        },
    ).json()

    # Tenant A cannot read, edit, archive, or upload image to Tenant B's product
    assert client.get(f"/api/v1/stores/{s_b['id']}/products/{p_b['id']}", headers=h_a).status_code == 404
    assert (
        client.patch(
            f"/api/v1/stores/{s_b['id']}/products/{p_b['id']}",
            headers=h_a,
            json={"price_amount": "1.00"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/stores/{s_b['id']}/products/{p_b['id']}", headers=h_a).status_code == 404

    # Storefront A never leaks Storefront B's products
    sf_a = client.get("/api/v1/storefront/products", headers={"X-Store-Host": "shop-alpha-de.localhost:3000"}).json()
    sf_b = client.get("/api/v1/storefront/products", headers={"X-Store-Host": "shop-beta-de.localhost:3000"}).json()
    assert len(sf_a) == 0
    assert len(sf_b) == 1 and sf_b[0]["sku"] == "BETA-1"
