"""
Live PostgreSQL Row-Level Security (RLS) Integration Test.
Executes ONLY when TEST_DATABASE_URL points to a real PostgreSQL instance with a non-superuser app role.
Clearly reports SKIPPED (never falsely claiming PostgreSQL RLS passed) when running against SQLite.
"""
from decimal import Decimal
import os
import pytest
from sqlalchemy import text

from app.core.database import apply_rls_context
from app.models import Merchant, Product, Store


@pytest.mark.skipif(
    not os.environ.get("TEST_DATABASE_URL", "").startswith("postgresql"),
    reason="Requires live PostgreSQL via TEST_DATABASE_URL=postgresql+psycopg://... (non-superuser role).",
)
def test_live_postgresql_rls_enforces_cross_tenant_denial(db_session):
    apply_rls_context(db_session, is_platform_admin=True)
    m_a = Merchant(legal_name="RLS Tenant A GmbH", display_name="RLS A")
    m_b = Merchant(legal_name="RLS Tenant B GmbH", display_name="RLS B")
    db_session.add_all([m_a, m_b])
    db_session.flush()

    s_a = Store(merchant_id=m_a.id, slug="rls-live-a", subdomain="rls-live-a.marhaba.com", display_name="RLS A")
    s_b = Store(merchant_id=m_b.id, slug="rls-live-b", subdomain="rls-live-b.marhaba.com", display_name="RLS B")
    db_session.add_all([s_a, s_b])
    db_session.flush()

    p_b = Product(
        merchant_id=m_b.id,
        store_id=s_b.id,
        sku="RLS-B-1",
        pos_name="Secret B",
        online_title="Secret B",
        slug="secret-b",
        price_amount=Decimal("10.00"),
        currency_code="EUR",
        tax_rate=Decimal("19.00"),
    )
    db_session.add(p_b)
    db_session.commit()

    # Switch transaction context to Tenant A -> Tenant B rows MUST be invisible at PostgreSQL engine level!
    apply_rls_context(db_session, merchant_id=m_a.id, is_platform_admin=False)
    visible_stores = db_session.execute(text("SELECT id FROM stores")).fetchall()
    visible_products = db_session.execute(text("SELECT id FROM products")).fetchall()
    assert {r[0] for r in visible_stores} == {s_a.id}
    assert len(visible_products) == 0

    # Cross-tenant UPDATE / DELETE affects 0 rows
    upd = db_session.execute(text("UPDATE products SET online_title = 'Hacked' WHERE id = :pid"), {"pid": p_b.id})
    assert upd.rowcount == 0
    dele = db_session.execute(text("DELETE FROM products WHERE id = :pid"), {"pid": p_b.id})
    assert dele.rowcount == 0
