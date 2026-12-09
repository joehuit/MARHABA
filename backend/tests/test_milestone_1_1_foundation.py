from decimal import Decimal
import io
from pathlib import Path
from alembic import command
from alembic.config import Config
import pytest
from pydantic import ValidationError
from sqlalchemy import inspect

from app.core.config import RESERVED_STORE_SLUGS, Settings
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.models import AuditLog, InventorySnapshot, Merchant, Product, Store
from app.services.audit_service import write_audit_log


BACKEND_DIR = Path(__file__).resolve().parent.parent


def test_wave1_germany_eur_only_config_guards():
    s = Settings()
    assert s.wave1_country_code == "DE"
    assert s.wave1_currency_code == "EUR"
    assert s.wave1_default_locale == "de-DE"
    assert s.wave1_timezone == "Europe/Berlin"
    assert s.max_primary_pos_devices_per_store == 1
    assert "admin" in RESERVED_STORE_SLUGS and "api" in RESERVED_STORE_SLUGS

    with pytest.raises(ValidationError):
        Settings(wave1_currency_code="USD")

    with pytest.raises(ValidationError):
        Settings(wave1_country_code="FR")


def test_scrypt_password_hashing_and_jwt_roundtrip():
    hashed = hash_password("MarhabaSecure2026!")
    assert hashed.startswith("scrypt$")
    assert verify_password("MarhabaSecure2026!", hashed) is True
    assert verify_password("WrongPassword!", hashed) is False

    token = create_access_token(
        user_id="user-1",
        email="owner@example.de",
        merchant_id="merchant-1",
        role="owner",
    )
    decoded = decode_access_token(token)
    assert decoded["sub"] == "user-1"
    assert decoded["merchant_id"] == "merchant-1"
    assert decoded["role"] == "owner"
    assert decoded["is_platform_admin"] is False


def test_health_and_readiness_endpoints(client):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["X-Frame-Options"] == "DENY"
    assert resp.headers["X-Request-ID"].startswith("req_")
    body = resp.json()
    assert body["status"] == "ok"
    assert body["wave1"]["country"] == "DE"
    assert body["wave1"]["currency"] == "EUR"
    assert body["wave1"]["default_locale"] == "de-DE"

    ready = client.get("/api/v1/health/ready")
    assert ready.status_code == 200
    assert ready.json()["database"] == "connected"


def test_alembic_schema_tables_created(migrated_engine):
    inspector = inspect(migrated_engine)
    tables = set(inspector.get_table_names())
    expected = {
        "users",
        "refresh_tokens",
        "merchants",
        "merchant_members",
        "stores",
        "store_domains",
        "slug_tombstones",
        "sync_devices",
        "product_categories",
        "products",
        "product_images",
        "inventory_snapshots",
        "audit_logs",
    }
    assert expected.issubset(tables)


def test_postgres_rls_and_primary_device_sql_generated_by_alembic(capsys):
    """Verify Alembic generates exact PostgreSQL FORCE ROW LEVEL SECURITY and 1-primary-device partial index SQL."""
    alembic_cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", "postgresql+psycopg://user:pass@localhost/db")

    # Temporarily override env URL for offline PostgreSQL SQL generation
    import os
    from app.core.config import get_settings

    prev = os.environ.get("DATABASE_URL")
    os.environ["DATABASE_URL"] = "postgresql+psycopg://user:pass@localhost/db"
    get_settings.cache_clear()
    try:
        command.upgrade(alembic_cfg, "head", sql=True)
    finally:
        if prev is not None:
            os.environ["DATABASE_URL"] = prev
        get_settings.cache_clear()

    sql_text = capsys.readouterr().out
    assert "ENABLE ROW LEVEL SECURITY" in sql_text
    assert "FORCE ROW LEVEL SECURITY" in sql_text
    assert "CREATE POLICY tenant_isolation_products ON products" in sql_text
    assert "CREATE POLICY tenant_isolation_stores ON stores" in sql_text
    assert "CREATE UNIQUE INDEX uq_sync_devices_active_primary_per_store" in sql_text


def test_inventory_available_stock_formula_and_audit_log(db_session):
    from app.core.database import apply_rls_context

    merchant = Merchant(legal_name="Bäckerei Müller GmbH", display_name="Bäckerei Müller")
    db_session.add(merchant)
    db_session.flush()
    apply_rls_context(db_session, merchant_id=merchant.id, is_platform_admin=False)

    store = Store(
        merchant_id=merchant.id,
        slug="baeckerei-mueller",
        subdomain="baeckerei-mueller.marhaba.com",
        display_name="Bäckerei Müller Online",
    )
    db_session.add(store)
    db_session.flush()

    product = Product(
        merchant_id=merchant.id,
        store_id=store.id,
        sku="BREAD-001",
        pos_name="Bauernbrot",
        online_title="Frisches Bauernbrot 1kg",
        slug="frisches-bauernbrot-1kg",
        price_amount=Decimal("4.50"),
        currency_code="EUR",
        tax_rate=Decimal("7.00"),
        tax_class="REDUCED",
    )
    db_session.add(product)
    db_session.flush()

    inv = InventorySnapshot(
        merchant_id=merchant.id,
        store_id=store.id,
        product_id=product.id,
        physical_stock=Decimal("10.000"),
        reserved_online_stock=Decimal("2.000"),
        safety_stock=Decimal("1.000"),
        max_online_allocation=Decimal("5.000"),
    )
    db_session.add(inv)
    write_audit_log(
        db_session,
        action="STORE_PROVISIONED",
        entity_type="store",
        entity_id=str(store.id),
        merchant_id=merchant.id,
        details={"slug": store.slug},
    )
    db_session.commit()

    # Raw = 10 - 2 - 1 = 7, capped at max_online_allocation = 5
    assert inv.available_online_stock == Decimal("5.000")
    assert db_session.query(AuditLog).filter_by(merchant_id=merchant.id, action="STORE_PROVISIONED").count() == 1
