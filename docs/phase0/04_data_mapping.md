# Deliverable D — Exact Data Mapping (MARHABA POS SQLite v15 ↔ MARHABA CLOUD PostgreSQL)

> [!IMPORTANT]
> **Strict Audit Rule:** Every POS column listed below is verified directly against `workspace/backend/database/schema.sql` and `workspace/backend/database/migrations.py` (`v1`–`v15`). Per `OQ-01` (2026-12-08), live/sanitized DB verification is deferred to a mandatory pre-Phase-4 gate. No POS fields have been invented.

---

## 1. Products (`products` ↔ `cloud.products` + `cloud.product_images` + `cloud.inventory_snapshots`)

| MARHABA POS (`products`) | Type | Cloud Target | Transform / Sync Rule | Owner |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INTEGER PK` | `products.pos_product_id` | External POS reference; Cloud assigns `id (UUIDv7)`. | POS |
| `sku` | `TEXT UNIQUE NOT NULL` | `products.sku` | Unique per `(merchant_id, store_id)`. | POS |
| `barcode` | `TEXT UNIQUE` | `products.barcode` | Nullable; unique per store when present. | POS |
| `name` | `TEXT NOT NULL` | `products.pos_name` (+ initial `online_title`) | Dashboard `online_title` never overwritten by POS sync. | POS / Shared |
| `description` | `TEXT` | `products.pos_description` | Initial seed only; Dashboard `online_description` preserved. | POS / Cloud |
| `category_id` | `INTEGER FK` | `products.category_id (UUID)` | Resolved via `cloud_entity_map`. | POS |
| `brand_id` | `INTEGER FK` | `products.brand_name` / `brand_id` | Mapped via entity map or brand name snapshot. | POS |
| `default_supplier_id`, `cost_price` | `INTEGER` / `REAL` | *Local POS only (never exposed to Storefront)* | Internal procurement & cost data stay local. | POS Only |
| `sale_price` | `REAL` | `products.price_amount (NUMERIC(14,2))` | `Decimal(str(val)).quantize(0.01, ROUND_HALF_UP)` + `currency_code = 'EUR'` (Wave 1). | POS (Default) |
| `wholesale_price` | `REAL` | `products.wholesale_price (NUMERIC(14,2))` | Optional metadata; not shown on public retail storefront. | POS |
| `current_stock` | `REAL` | `inventory_snapshots.physical_stock (NUMERIC(14,3))` | Exact decimal; feeds `available_online_stock`. | POS |
| `min_stock_alert`, `unit`, `track_stock` | `REAL` / `TEXT` / `BOOLEAN` | `low_stock_threshold`, `unit`, `track_stock` | `track_stock = 0` disables stock constraint online. | POS |
| `image_path` | `TEXT` | `product_images` (`source='POS'`, `sort_order=0`) | Uploaded via S3 presign; Dashboard gallery images preserved. | POS / Cloud |
| `tax_rate`, `tax_class` (v15) | `REAL` / `TEXT` | `products.tax_rate (NUMERIC(5,2))`, `tax_class` | Product-level German VAT (`19.00`, `7.00`, `0.00`). Never auto-forced to 19% (`OQ-02`). | POS |
| `is_active`, `is_archived` | `BOOLEAN` | `products.is_active_pos` | Inactive/archived in POS automatically hides product online. | POS |
| `created_at`, `updated_at` | `DATETIME` | `products.pos_updated_at (TIMESTAMPTZ)` | Converted from `Europe/Berlin` to UTC. | POS |

**Cloud-Managed Fields (Not in POS v15):** `slug`, `online_title`, `online_description`, `seo_title`, `seo_description`, `is_published_online`, `promo_price`, `product_images[]` (gallery), `safety_stock`, `max_online_allocation`, `reserved_online_stock`.

---

## 2. Categories & Customers

- **Categories (`categories` ↔ `product_categories`):** `id` → `pos_category_id`, `name` → `name` + `slug`, `description`, `icon`, `parent_id`, `sort_order` (v6), `is_active`.
- **Customers (`customers` ↔ `customers` + `delivery_addresses`):** `id` → `pos_customer_id`, `name` → `full_name` (walk-in `"زبون نقدي عام"` never synced), `phone` (primary soft-match key), `email` (v3, lowercase), `address` (unstructured text in POS vs. structured `{street, house_number, postal_code, city, country_code='DE'}` in Cloud). Local `credit_limit` / `current_balance` remain POS-only.

---

## 3. Online Orders → POS Sales at Dispatch / Handover (`OQ-03`)

| Cloud Trigger Event | MARHABA POS Action | Mapping & Idempotency |
| :--- | :--- | :--- |
| `NEW` → `RECEIVED_BY_POS` | Store order in additive `cloud_online_orders`; show Windows notification. | **No `sales` row created. No stock deducted.** |
| `RECEIVED_BY_POS` → `ACCEPTED` | Merchant accepts order; POS records local reservation in additive `cloud_stock_reservations`. | **No `sales` row created yet.** Physical `current_stock` unchanged; local UI warns cashiers of reserved units. |
| `CANCELLED` / `REJECTED` (pre-dispatch) | Delete/release `cloud_stock_reservations`; update `cloud_online_orders.status`. | **No `sales` row ever created.** |
| **`SHIPPED` (shipping) OR `DELIVERED` (in-store pickup)** | **Authoritative Sale-Conversion Event:** POS executes `sales_service.create_sale()` exactly once, deducts `products.current_stock`, releases reservation, pushes `pos_sale_id` + `pos_invoice_number` to Cloud. | Anchored by `sales.client_tx_id = "online_order:<cloud_order_uuid>"` (existing v10 `UNIQUE` index `idx_sales_client_tx_id`). Sequential `sales.invoice_number` (`INV-SAL-YYYYMMDD-XXXX`) preserved. German MwSt `pricing_mode`, `tax_mode`, `net_total`, `tax_breakdown_json` (v15) populated immutably. |
| `REFUNDED` (post-dispatch) | Merchant processes explicit return via POS `sale_returns` + Cloud `payment_ledger_entries` refund row. | Historical `sales` invoice remains immutable. |

---

## 4. Cloud Payment Ledger ↔ POS `sales` Reconciliation (`OQ-04`)

| Scenario | Cloud `payment_ledger_entries` | POS Financial Behavior (Preserving Existing `sales.payment_method` CHECK) |
| :--- | :--- | :--- |
| **Prepaid Bank Transfer** (verified before dispatch) | `payment_method='bank_transfer'`, `payment_status='PAID'`, `collection_channel='BANK_TRANSFER'`, `settlement_status='SETTLED'` | **Zero physical cash-drawer inflow.** Recorded in additive `cloud_payment_ledger` as external prepaid settlement linked to `pos_sale_id` so revenue is never double-counted. |
| **Direct Pickup COD** (paid at counter handover) | `payment_method='cod'`, `payment_status='PAID'`, `collection_channel='IN_STORE_PICKUP_CASH'` or `'IN_STORE_PICKUP_CARD'`, `settlement_status='SETTLED'` | Handover confirms both sale AND physical payment simultaneously (`cash` adds to till; `card` records terminal payment). Zero contradiction. |
| **Shipped COD** (dispatched; courier collects later) | `payment_method='cod'`, `payment_status='AWAITING_COLLECTION'`, `collection_channel='COURIER_COD'`, `settlement_status='PENDING_REMITTANCE'` → updated to `PAID` / `SETTLED` when courier remits funds | **Never** creates customer debt (`customers.current_balance`) and **never** adds uncollected cash to the physical cash drawer. See Section 5 below for the exact Phase 4 technical resolution. |

---

## 5. Technical Contradictions & Friction Points with Audited POS v2.0.0

1. **Contradiction 1 — Shipped COD at Dispatch vs. `sales.payment_method` CHECK Constraint (`OQ-03` + `OQ-04`):**
   - *Audited Code Reality:* `schema.sql` enforces `sales.payment_method CHECK (payment_method IN ('cash', 'credit', 'partial', 'card'))`. In `sales_service.py`: `'cash'` adds physical cash-drawer inflow; `'credit'` increases `customers.current_balance` (debt); `'card'` sets `paid_amount = total_amount, remaining_amount = 0`.
   - *Conflict:* For **shipped COD**, at dispatch time the cash is neither in the physical cash drawer (`'cash'` wrong), nor customer debt (`'credit'` forbidden by `OQ-04`), nor settled card revenue (`'card'` misleading in local payment-method reports).
   - *Resolution (Phase 4 — Does Not Block Phase 1):* Keep `sales.payment_method` CHECK constraint untouched during Phase 1–3. In Phase 4 additive migration `v16`, add a local `cloud_payment_ledger` table + nullable additive column `sales.settlement_channel TEXT` (e.g., `'ONLINE_PREPAID'`, `'ONLINE_COD_PENDING'`, `'ONLINE_COD_SETTLED'`). When a shipped COD sale is created at dispatch, `actual_cash_inflow = 0.0`, `customers.current_balance` is untouched, and POS financial reports read `cloud_payment_ledger` / `settlement_channel` to separate *Dispatched Sales*, *Pending COD Collections*, and *External Prepaid Settlements* from physical cash/card totals.
2. **Contradiction 2 — Stock Reservation Window Between Acceptance and Dispatch (`OQ-03`):**
   - *Audited Code Reality:* `products` only has `current_stock` (`REAL`), no `reserved_stock` column.
   - *Resolution (Phase 4):* Track local online reservations in additive table `cloud_stock_reservations` created on `ACCEPTED` and deleted on `SHIPPED`/`DELIVERED`/`CANCELLED`, and display `Available Counter Stock = current_stock - SUM(reserved_qty)` in the POS UI.
3. **Minor Localization Friction — Hardcoded `"د.ج"` in `sales_service.py` (`OQ-02`):**
   - Lines 273–276 and 307–308 of `sales_service.py` hardcode `"د.ج"` in Arabic validation messages despite `marhaba/brand.json` setting `EUR`/`€`. Untouched in Phase 0; scheduled for cleanup in Phase 4.
4. **Shipping Fee Line Item Gap:**
   - `sales` has no `shipping_amount` column. Phase 4 will either represent shipping as a dedicated non-stock service item (`track_stock = 0`) on `sale_items` or add a nullable `sales.shipping_amount REAL DEFAULT 0.0` column (additive `v16`), preserving VAT breakdown accuracy.

---

## 6. Proposed Strictly Additive POS Tables (Future Phase 4 — Migration `v16` Proposal Only)

> [!CAUTION]
> **DO NOT APPLY IN PHASE 0–3.** All Phase 4 POS additions must be strictly additive (`CREATE TABLE IF NOT EXISTS` / nullable `ALTER TABLE` guarded by `PRAGMA table_info`) with an automatic pre-migration `.mpbak` backup:

1. **`cloud_sync_config`**: `cloud_api_base_url`, `store_id`, `device_id`, `device_token_encrypted`, `sync_epoch`, `last_pull_cursor`, `last_successful_sync_at`, `sync_enabled`.
2. **`cloud_entity_map`**: `(entity_type, local_id)` ↔ `cloud_uuid`, `last_synced_version`, `last_synced_hash`.
3. **`cloud_sync_outbox`**: Local transactional outbox (`event_id UUID UNIQUE`, `entity_type`, `local_id`, `event_type`, `payload_json`, `status`, `retry_count`, `next_retry_at`, `last_error`).
4. **`cloud_online_orders`**: Durable local cache of incoming online orders (`cloud_order_id UUID UNIQUE`, `order_number`, `fulfillment_type`, `status`, customer & shipping snapshots, `items_json`, `total_amount`, `currency_code`, `linked_sale_id REFERENCES sales(id)`).
5. **`cloud_stock_reservations`**: Local online reservations (`cloud_order_id`, `product_id REFERENCES products(id)`, `reserved_qty`, `created_at`) bridging `ACCEPTED` → `DISPATCH/HANDOVER`.
6. **`cloud_payment_ledger`**: Local mirror of Cloud payment & settlement status linked to `cloud_order_id` and `linked_sale_id` so POS financial reports never double-count prepaid orders or turn COD into customer debt.
