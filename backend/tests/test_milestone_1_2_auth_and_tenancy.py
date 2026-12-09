from datetime import datetime, timedelta, timezone
import uuid
from app.models import SlugTombstone


def _register(client, email: str, slug: str, legal_name: str):
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": "StrongPassword123!",
            "full_name": "Max Mustermann",
            "merchant_legal_name": legal_name,
            "initial_store_slug": slug,
            "initial_store_name": f"{legal_name} Online",
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_register_login_refresh_rotation_and_replay_detection(client):
    reg = _register(client, "owner.m12@example.de", "berlin-tech-m12", "Berlin Tech GmbH")
    access1 = reg["access_token"]
    refresh1 = reg["refresh_token"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access1}"})
    assert me.status_code == 200
    assert me.json()["email"] == "owner.m12@example.de"

    # Rotate refresh1 -> refresh2
    rot = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh1})
    assert rot.status_code == 200
    refresh2 = rot.json()["refresh_token"]
    assert refresh2 != refresh1

    # Replay old refresh1 -> MUST fail with REFRESH_TOKEN_REUSED and revoke family (including refresh2!)
    replay = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh1})
    assert replay.status_code == 401
    assert replay.json()["error"]["code"] == "REFRESH_TOKEN_REUSED"

    # refresh2 must now also be revoked!
    after_replay = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh2})
    assert after_replay.status_code == 401


def test_password_change_and_relogin(client):
    reg = _register(client, "pwchange@example.de", "hamburg-shop", "Hamburg Shop GmbH")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    ch = client.post(
        "/api/v1/auth/change-password",
        headers=headers,
        json={"current_password": "StrongPassword123!", "new_password": "NewStrongPassword456!"},
    )
    assert ch.status_code == 204

    # Old password fails
    bad = client.post("/api/v1/auth/login", json={"email": "pwchange@example.de", "password": "StrongPassword123!"})
    assert bad.status_code == 401

    # New password succeeds
    ok = client.post("/api/v1/auth/login", json={"email": "pwchange@example.de", "password": "NewStrongPassword456!"})
    assert ok.status_code == 200


def test_subdomain_reserved_tombstone_and_host_resolution(client, db_session):
    reg = _register(client, "subdom@example.de", "munich-coffee", "Munich Coffee GmbH")
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    # Reserved slug blocked
    r_res = client.post(
        "/api/v1/stores",
        headers=headers,
        json={"slug": "admin", "display_name": "Admin Hijack"},
    )
    assert r_res.status_code == 409
    assert r_res.json()["error"]["code"] == "RESERVED_STORE_SLUG"

    # Tombstone slug blocked (subdomain takeover protection)
    db_session.add(
        SlugTombstone(
            slug="locked-legacy-shop",
            former_merchant_id=uuid.uuid4(),
            locked_until=datetime.now(timezone.utc) + timedelta(days=30),
        )
    )
    db_session.commit()
    r_tomb = client.post(
        "/api/v1/stores",
        headers=headers,
        json={"slug": "locked-legacy-shop", "display_name": "Takeover Attempt"},
    )
    assert r_tomb.status_code == 409
    assert r_tomb.json()["error"]["code"] == "SLUG_IN_COOLDOWN"

    # Host-based local subdomain resolution
    res_local = client.get("/api/v1/storefront/resolve", headers={"X-Store-Host": "munich-coffee.localhost:3000"})
    assert res_local.status_code == 200
    assert res_local.json()["slug"] == "munich-coffee"
    assert res_local.json()["currency_code"] == "EUR"

    # Invalid / injected host rejected
    res_bad = client.get("/api/v1/storefront/resolve", headers={"X-Store-Host": "evil.attacker.com"})
    assert res_bad.status_code == 404


def test_cross_tenant_store_and_audit_isolation(client):
    tenant_a = _register(client, "tenant.a@example.de", "tenant-a-shop", "Tenant A GmbH")
    tenant_b = _register(client, "tenant.b@example.de", "tenant-b-shop", "Tenant B GmbH")

    headers_a = {"Authorization": f"Bearer {tenant_a['access_token']}"}
    headers_b = {"Authorization": f"Bearer {tenant_b['access_token']}"}

    stores_a = client.get("/api/v1/stores", headers=headers_a).json()
    stores_b = client.get("/api/v1/stores", headers=headers_b).json()
    assert len(stores_a) == 1 and stores_a[0]["slug"] == "tenant-a-shop"
    assert len(stores_b) == 1 and stores_b[0]["slug"] == "tenant-b-shop"

    store_b_id = stores_b[0]["id"]

    # Tenant A CANNOT read or update Tenant B's store
    assert client.get(f"/api/v1/stores/{store_b_id}", headers=headers_a).status_code == 404
    assert (
        client.patch(
            f"/api/v1/stores/{store_b_id}",
            headers=headers_a,
            json={"display_name": "Hacked By A"},
        ).status_code
        == 404
    )

    # Tenant A's audit logs contain ONLY Tenant A's merchant_id
    logs_a = client.get("/api/v1/merchants/current/audit-logs", headers=headers_a).json()
    assert len(logs_a) >= 1
    assert all(log["merchant_id"] == tenant_a["user"]["active_merchant_id"] for log in logs_a)
