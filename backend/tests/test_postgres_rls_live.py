"""
Live PostgreSQL 16 Row-Level Security (RLS) Integration Test (Task 1).
Executes ONLY when TEST_DATABASE_URL points to a real PostgreSQL instance.
Verifies:
  1. Application role is non-superuser and cannot bypass RLS (rolsuper=false, rolbypassrls=false).
  2. Cross-tenant SELECT denial (Tenant A sees 0 rows of Tenant B).
  3. Cross-tenant INSERT denial (PostgreSQL RLS WITH CHECK blocks inserting Tenant B merchant_id under Tenant A context).
  4. Cross-tenant UPDATE denial (0 rows affected).
  5. Cross-tenant DELETE denial (0 rows affected).
  6. Separate platform-admin context visibility (app.is_platform_admin = 'true').
"""
from decimal import Decimal
import os
import uuid
import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.core.database import apply_rls_context
from app.models import Merchant, Product, Store


@pytest.mark.skipif(
    not os.environ.get("TEST_DATABASE_URL", "").startswith("postgresql"),
    reason="Requires live PostgreSQL via TEST_DATABASE_URL=postgresql+psycopg://... (non-superuser role).",
)
def test_live_postgresql_rls_select_insert_update_delete_and_admin(db_session):
    # 1. Verify connected role is NOT superuser and CANNOT bypass RLS
    role_info = db_session.execute(
        text("SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;")
    ).fetchone()
    assert role_info is not None
    assert role_info[1] is False, f"Role {role_info[0]} must NOT be superuser!"
    assert role_info[2] is False, f"Role {role_info[0]} must NOT have BYPASSRLS!"

    # Seed two independent tenants using platform-admin context
    apply_rls_context(db_session, is_platform_admin=True)
    suffix = uuid.uuid4().hex[:6]
    m_a = Merchant(legal_name=f"RLS Tenant A {suffix} GmbH", display_name=f"RLS A {suffix}")
    m_b = Merchant(legal_name=f"RLS Tenant B {suffix} GmbH", display_name=f"RLS B {suffix}")
    db_session.add_all([m_a, m_b])
    db_session.flush()

    s_a = Store(
        merchant_id=m_a.id,
        slug=f"rls-a-{suffix}",
        subdomain=f"rls-a-{suffix}.marhaba.com",
        display_name=f"RLS A {suffix}",
    )
    s_b = Store(
        merchant_id=m_b.id,
        slug=f"rls-b-{suffix}",
        subdomain=f"rls-b-{suffix}.marhaba.com",
        display_name=f"RLS B {suffix}",
    )
    db_session.add_all([s_a, s_b])
    db_session.flush()

    p_b = Product(
        merchant_id=m_b.id,
        store_id=s_b.id,
        sku=f"RLS-B-{suffix}",
        pos_name="Secret Tenant B Product",
        online_title="Secret Tenant B Product",
        slug=f"secret-b-{suffix}",
        price_amount=Decimal("49.90"),
        currency_code="EUR",
        tax_rate=Decimal("19.00"),
    )
    db_session.add(p_b)
    db_session.commit()

    # 2. Switch to Tenant A context -> SELECT sees ONLY Tenant A
    apply_rls_context(db_session, merchant_id=m_a.id, is_platform_admin=False)
    visible_stores = {r[0] for r in db_session.execute(text("SELECT id FROM stores")).fetchall()}
    visible_products = {r[0] for r in db_session.execute(text("SELECT id FROM products")).fetchall()}
    assert s_a.id in visible_stores
    assert s_b.id not in visible_stores
    assert p_b.id not in visible_products

    # 3. Cross-tenant INSERT under Tenant A targeting Tenant B merchant_id MUST fail RLS WITH CHECK!
    sp = db_session.begin_nested()
    with pytest.raises(DBAPIError):
        db_session.execute(
            text(
                """
                INSERT INTO product_categories (id, merchant_id, store_id, name, slug, sort_order, is_active, created_at, updated_at)
                VALUES (:id, :mid, :sid, 'Injected', 'injected-cat', 0, true, NOW(), NOW())
                """
            ),
            {"id": uuid.uuid4(), "mid": m_b.id, "sid": s_b.id},
        )
    sp.rollback()

    # 4. Cross-tenant UPDATE affects 0 rows
    upd = db_session.execute(
        text("UPDATE products SET online_title = 'Hacked By A' WHERE id = :pid"),
        {"pid": p_b.id},
    )
    assert upd.rowcount == 0

    # 5. Cross-tenant DELETE affects 0 rows
    dele = db_session.execute(
        text("DELETE FROM products WHERE id = :pid"),
        {"pid": p_b.id},
    )
    assert dele.rowcount == 0

    # 6. Platform Admin context sees both Tenant A and Tenant B rows
    apply_rls_context(db_session, merchant_id=None, is_platform_admin=True)
    admin_stores = {r[0] for r in db_session.execute(text("SELECT id FROM stores")).fetchall()}
    assert s_a.id in admin_stores and s_b.id in admin_stores
    p_b_check = db_session.execute(
        text("SELECT online_title FROM products WHERE id = :pid"),
        {"pid": p_b.id},
    ).scalar()
    assert p_b_check == "Secret Tenant B Product"
