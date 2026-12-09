"""Phase 1 Foundation: Multi-Tenant Schema, Subdomain Provisioning, Catalog, Audit & PostgreSQL RLS.

Revision ID: 20261208_0001
Revises:
Create Date: 2026-12-08
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "20261208_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TENANT_RLS_TABLES = [
    "merchant_members",
    "stores",
    "store_domains",
    "sync_devices",
    "product_categories",
    "products",
    "product_images",
    "inventory_snapshots",
    "audit_logs",
]


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(512), nullable=False),
        sa.Column("full_name", sa.String(200), nullable=False),
        sa.Column("preferred_language", sa.String(10), nullable=False, server_default="de"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_email_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_platform_admin", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("mfa_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("mfa_secret_encrypted", sa.String(512), nullable=True),
        sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "refresh_tokens",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("token_hash", sa.String(128), nullable=False, unique=True),
        sa.Column("family_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_refresh_tokens_user_family", "refresh_tokens", ["user_id", "family_id"])

    op.create_table(
        "merchants",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("legal_name", sa.String(255), nullable=False),
        sa.Column("display_name", sa.String(255), nullable=False),
        sa.Column("country_code", sa.String(2), nullable=False, server_default="DE"),
        sa.Column("currency_code", sa.String(3), nullable=False, server_default="EUR"),
        sa.Column("default_locale", sa.String(16), nullable=False, server_default="de-DE"),
        sa.Column("timezone", sa.String(64), nullable=False, server_default="Europe/Berlin"),
        sa.Column("vat_id", sa.String(64), nullable=True),
        sa.Column("tax_mode", sa.String(32), nullable=False, server_default="STANDARD"),
        sa.Column("status", sa.String(32), nullable=False, server_default="ACTIVE"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "merchant_members",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("role", sa.String(32), nullable=False, server_default="owner"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("merchant_id", "user_id", name="uq_merchant_members_merchant_user"),
    )
    op.create_index("ix_merchant_members_merchant_id", "merchant_members", ["merchant_id"])
    op.create_index("ix_merchant_members_user_id", "merchant_members", ["user_id"])

    op.create_table(
        "stores",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("slug", sa.String(63), nullable=False, unique=True),
        sa.Column("subdomain", sa.String(255), nullable=False, unique=True),
        sa.Column("display_name", sa.String(200), nullable=False),
        sa.Column("tagline", sa.String(300), nullable=True),
        sa.Column("country_code", sa.String(2), nullable=False, server_default="DE"),
        sa.Column("currency_code", sa.String(3), nullable=False, server_default="EUR"),
        sa.Column("default_language", sa.String(10), nullable=False, server_default="de"),
        sa.Column("default_locale", sa.String(16), nullable=False, server_default="de-DE"),
        sa.Column("timezone", sa.String(64), nullable=False, server_default="Europe/Berlin"),
        sa.Column("pricing_mode", sa.String(16), nullable=False, server_default="BRUTTO"),
        sa.Column("tax_mode", sa.String(32), nullable=False, server_default="STANDARD"),
        sa.Column("logo_storage_key", sa.String(512), nullable=True),
        sa.Column("primary_color", sa.String(16), nullable=False, server_default="#234292"),
        sa.Column("accent_color", sa.String(16), nullable=False, server_default="#38CAC8"),
        sa.Column("contact_email", sa.String(255), nullable=True),
        sa.Column("contact_phone", sa.String(64), nullable=True),
        sa.Column("contact_address", sa.Text(), nullable=True),
        sa.Column("policies_json", sa.JSON(), nullable=False),
        sa.Column("stale_warning_minutes", sa.Integer(), nullable=False, server_default="60"),
        sa.Column("auto_pause_checkout_minutes", sa.Integer(), nullable=True),
        sa.Column("last_pos_sync_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(32), nullable=False, server_default="ACTIVE"),
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_stores_merchant_id", "stores", ["merchant_id"])
    op.create_index("ix_stores_slug", "stores", ["slug"], unique=True)
    op.create_index("ix_stores_subdomain", "stores", ["subdomain"], unique=True)

    op.create_table(
        "store_domains",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("store_id", sa.Uuid(as_uuid=True), sa.ForeignKey("stores.id", ondelete="CASCADE"), nullable=False),
        sa.Column("domain", sa.String(255), nullable=False, unique=True),
        sa.Column("verification_token", sa.String(128), nullable=False),
        sa.Column("status", sa.String(32), nullable=False, server_default="PENDING_DNS"),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("store_id", "domain", name="uq_store_domains_store_domain"),
    )

    op.create_table(
        "slug_tombstones",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("slug", sa.String(63), nullable=False, unique=True),
        sa.Column("former_merchant_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("locked_until", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "sync_devices",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("store_id", sa.Uuid(as_uuid=True), sa.ForeignKey("stores.id", ondelete="CASCADE"), nullable=False),
        sa.Column("device_name", sa.String(120), nullable=False),
        sa.Column("pos_machine_id", sa.String(64), nullable=False),
        sa.Column("token_hash", sa.String(128), nullable=False, unique=True),
        sa.Column("is_primary", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("status", sa.String(32), nullable=False, server_default="ACTIVE"),
        sa.Column("sync_epoch", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("pos_app_version", sa.String(32), nullable=True),
        sa.Column("last_heartbeat_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_sync_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_sync_devices_merchant_id", "sync_devices", ["merchant_id"])
    op.create_index("ix_sync_devices_store_id", "sync_devices", ["store_id"])

    op.create_table(
        "product_categories",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("store_id", sa.Uuid(as_uuid=True), sa.ForeignKey("stores.id", ondelete="CASCADE"), nullable=False),
        sa.Column("pos_category_id", sa.BigInteger(), nullable=True),
        sa.Column("parent_id", sa.Uuid(as_uuid=True), sa.ForeignKey("product_categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("slug", sa.String(160), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("store_id", "slug", name="uq_product_categories_store_slug"),
    )
    op.create_index("ix_product_categories_merchant_store", "product_categories", ["merchant_id", "store_id"])

    op.create_table(
        "products",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("store_id", sa.Uuid(as_uuid=True), sa.ForeignKey("stores.id", ondelete="CASCADE"), nullable=False),
        sa.Column("category_id", sa.Uuid(as_uuid=True), sa.ForeignKey("product_categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("pos_product_id", sa.BigInteger(), nullable=True),
        sa.Column("sku", sa.String(64), nullable=False),
        sa.Column("barcode", sa.String(64), nullable=True),
        sa.Column("pos_name", sa.String(220), nullable=False),
        sa.Column("pos_description", sa.Text(), nullable=True),
        sa.Column("unit", sa.String(32), nullable=False, server_default="Stück"),
        sa.Column("track_stock", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_active_pos", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("price_amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("promo_price_amount", sa.Numeric(14, 2), nullable=True),
        sa.Column("currency_code", sa.String(3), nullable=False, server_default="EUR"),
        sa.Column("tax_rate", sa.Numeric(5, 2), nullable=False, server_default="19.00"),
        sa.Column("tax_class", sa.String(32), nullable=False, server_default="STANDARD"),
        sa.Column("slug", sa.String(220), nullable=False),
        sa.Column("online_title", sa.String(220), nullable=False),
        sa.Column("online_description", sa.Text(), nullable=True),
        sa.Column("seo_title", sa.String(160), nullable=True),
        sa.Column("seo_description", sa.String(320), nullable=True),
        sa.Column("is_published_online", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("pos_updated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("store_id", "sku", name="uq_products_store_sku"),
        sa.UniqueConstraint("store_id", "slug", name="uq_products_store_slug"),
    )
    op.create_index("ix_products_merchant_store_published", "products", ["merchant_id", "store_id", "is_published_online"])

    op.create_table(
        "product_images",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("store_id", sa.Uuid(as_uuid=True), sa.ForeignKey("stores.id", ondelete="CASCADE"), nullable=False),
        sa.Column("product_id", sa.Uuid(as_uuid=True), sa.ForeignKey("products.id", ondelete="CASCADE"), nullable=False),
        sa.Column("storage_key", sa.String(512), nullable=False, unique=True),
        sa.Column("content_type", sa.String(64), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("alt_text", sa.String(255), nullable=True),
        sa.Column("source", sa.String(24), nullable=False, server_default="DASHBOARD"),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_primary", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_product_images_product_id", "product_images", ["product_id"])

    op.create_table(
        "inventory_snapshots",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("store_id", sa.Uuid(as_uuid=True), sa.ForeignKey("stores.id", ondelete="CASCADE"), nullable=False),
        sa.Column("product_id", sa.Uuid(as_uuid=True), sa.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("physical_stock", sa.Numeric(14, 3), nullable=False, server_default="0.000"),
        sa.Column("reserved_online_stock", sa.Numeric(14, 3), nullable=False, server_default="0.000"),
        sa.Column("safety_stock", sa.Numeric(14, 3), nullable=False, server_default="0.000"),
        sa.Column("max_online_allocation", sa.Numeric(14, 3), nullable=True),
        sa.Column("last_pos_sync_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("merchant_id", sa.Uuid(as_uuid=True), sa.ForeignKey("merchants.id", ondelete="SET NULL"), nullable=True),
        sa.Column("actor_user_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("actor_type", sa.String(32), nullable=False, server_default="MERCHANT_USER"),
        sa.Column("action", sa.String(120), nullable=False),
        sa.Column("entity_type", sa.String(80), nullable=False),
        sa.Column("entity_id", sa.String(80), nullable=True),
        sa.Column("details", sa.JSON(), nullable=False),
        sa.Column("ip_address", sa.String(64), nullable=True),
        sa.Column("request_id", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_audit_logs_merchant_created", "audit_logs", ["merchant_id", "created_at"])

    # PostgreSQL-only constraints & Row-Level Security (RLS)
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute(
            """
            CREATE UNIQUE INDEX uq_sync_devices_active_primary_per_store
            ON sync_devices (store_id)
            WHERE status = 'ACTIVE' AND is_primary = true
            """
        )
        for tbl in TENANT_RLS_TABLES:
            op.execute(f"ALTER TABLE {tbl} ENABLE ROW LEVEL SECURITY")
            op.execute(f"ALTER TABLE {tbl} FORCE ROW LEVEL SECURITY")
            op.execute(
                f"""
                CREATE POLICY tenant_isolation_{tbl} ON {tbl}
                USING (
                    current_setting('app.is_platform_admin', true) = 'true'
                    OR (
                        NULLIF(current_setting('app.current_merchant_id', true), '') IS NOT NULL
                        AND merchant_id = NULLIF(current_setting('app.current_merchant_id', true), '')::uuid
                    )
                )
                WITH CHECK (
                    current_setting('app.is_platform_admin', true) = 'true'
                    OR (
                        NULLIF(current_setting('app.current_merchant_id', true), '') IS NOT NULL
                        AND merchant_id = NULLIF(current_setting('app.current_merchant_id', true), '')::uuid
                    )
                )
                """
            )


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        for tbl in reversed(TENANT_RLS_TABLES):
            op.execute(f"DROP POLICY IF EXISTS tenant_isolation_{tbl} ON {tbl}")
            op.execute(f"ALTER TABLE {tbl} DISABLE ROW LEVEL SECURITY")
        op.execute("DROP INDEX IF EXISTS uq_sync_devices_active_primary_per_store")

    op.drop_table("audit_logs")
    op.drop_table("inventory_snapshots")
    op.drop_table("product_images")
    op.drop_table("products")
    op.drop_table("product_categories")
    op.drop_table("sync_devices")
    op.drop_table("slug_tombstones")
    op.drop_table("store_domains")
    op.drop_table("stores")
    op.drop_table("merchant_members")
    op.drop_table("merchants")
    op.drop_table("refresh_tokens")
    op.drop_table("users")
