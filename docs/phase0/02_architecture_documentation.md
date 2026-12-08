# Deliverable B — MARHABA PLATFORM Architecture Documentation

**Architecture Style:** Modular Monolith (Initial Release) — Local-First Desktop POS + Multi-Tenant Cloud + Independent Merchant Storefronts  
**Wave 1 Launch Scope (`OQ-02`):** Germany (`DE`), `EUR` (€) only, default language `de-DE` (`1.234,56 €`), timezone `Europe/Berlin`, wildcard subdomains (`https://{slug}.marhaba.com`), 1 primary POS device per store, COD + Bank Transfer + Manual Shipping.  
**Core Principle:** *MARHABA POS is the merchant's primary business management center. MARHABA STORE is the merchant's online sales channel. MARHABA CLOUD connects both.*

---

## 1. System Architecture Diagram

```mermaid
flowchart TB
    subgraph MerchantSite["Merchant Premises (Local-First Windows PC — 1 Primary Device/Store in Wave 1)"]
        POS_UI["MARHABA.exe (C# WebView2 Shell)"]
        POS_API["MARHABABackend.exe (FastAPI :8992)"]
        POS_DB[("SQLite WAL: marhaba_pos.db")]
        POS_SYNC["Cloud Sync Worker (Future Phase 4)"]
        POS_UI <--> POS_API
        POS_API <--> POS_DB
        POS_SYNC <--> POS_DB
    end

    subgraph PublicWeb["Public Internet (HTTPS / TLS 1.3)"]
        SHOPPER["End Customer Browser (Mobile / Desktop)"]
        MERCHANT_WEB["Merchant Browser (Remote Dashboard)"]
        OWNER_WEB["Platform Owner Browser (Super-Admin)"]
    end

    subgraph Edge["Edge / Reverse Proxy & Subdomain Tenant Router"]
        PROXY["Reverse Proxy + Wildcard TLS (*.marhaba.com) — Custom Domains Deferred Post-Wave 1"]
    end

    subgraph FrontendApps["Next.js + TypeScript Frontend Layer (Shared i18n: DE primary + EN/FR/AR, extensible to ES)"]
        STOREFRONT["MARHABA STORE (Multi-Tenant SSR/ISR Storefront Engine)"]
        DASHBOARD["MARHABA MERCHANT DASHBOARD (app.marhaba.com)"]
        ADMIN_UI["MARHABA ADMIN (admin.marhaba.com)"]
    end

    subgraph CloudCore["MARHABA CLOUD (Python FastAPI Modular Monolith)"]
        API["Versioned REST API (/api/v1/*)"]
        AUTH_MOD["Auth, RBAC, MFA & Device Registry (device_id)"]
        TENANT_MW["Tenant Isolation & RLS Context Middleware"]
        CAT_MOD["Catalog, Media & Storefront Module"]
        INV_MOD["Inventory & Reservation Engine"]
        ORD_MOD["Order State Machine (Reservation -> Dispatch/Handover Sale)"]
        PAY_MOD["Cloud Payment & Settlement Ledger (COD / Bank Transfer)"]
        SYNC_MOD["Sync Ingestion, Outbox & Cursor Engine"]
        BILL_MOD["Subscriptions, Plans & Entitlements (EUR)"]
        ADAPT_MOD["Provider-Independent Payment & Shipping Interfaces"]
        NOTIFY_MOD["Realtime Push (SSE) + Email/Webhook Notifier"]
    end

    subgraph DataInfra["Cloud Data & Async Infrastructure"]
        PG[("PostgreSQL 16 (RLS Enforced)")]
        REDIS[("Redis (Queue, Cache, Rate Limits, Pub/Sub)")]
        WORKER["Background Worker (ARQ / Celery)"]
        S3[("S3-Compatible Object Storage (Tenant-Prefixed Media & Backups)")]
    end

    SHOPPER --> PROXY --> STOREFRONT --> API
    MERCHANT_WEB --> PROXY --> DASHBOARD --> API
    OWNER_WEB --> PROXY --> ADMIN_UI --> API
    POS_SYNC <-->|"HTTPS Device Token (device_id) + Idempotency Keys"| API

    API --> TENANT_MW --> AUTH_MOD
    TENANT_MW --> CAT_MOD
    TENANT_MW --> INV_MOD
    TENANT_MW --> ORD_MOD
    TENANT_MW --> PAY_MOD
    TENANT_MW --> SYNC_MOD
    TENANT_MW --> BILL_MOD
    ORD_MOD --> ADAPT_MOD
    ORD_MOD --> NOTIFY_MOD

    CloudCore <--> PG
    CloudCore <--> REDIS
    WORKER <--> PG
    WORKER <--> REDIS
    CAT_MOD <--> S3
    WORKER <--> S3
```

---

## 2. Component Responsibilities

| Component | Stack | Authoritative Ownership | Strictly Forbidden |
| :--- | :--- | :--- | :--- |
| **MARHABA POS** | C# WebView2 + Python FastAPI + SQLite WAL | Local sales, POS invoices, physical stock counts, purchases, suppliers, cash register, local debts, repairs, offline `WL2` license validation. Retains 4 languages (`de`, `en`, `fr`, `ar`) in Wave 1 (`OQ-08`). | Never requires internet to operate; never exposed directly over the internet; never loses local data on sync failure; never modifies `WL2` Ed25519 keys. |
| **MARHABA CLOUD** | Python + FastAPI + PostgreSQL + Redis + S3 | Merchant accounts, tenant isolation, subdomain provisioning, online catalog overlays, stock reservations, durable online order queue, **Cloud Payment & Settlement Ledger**, sync state/cursors, EUR subscriptions, audit logs. | Never connects directly to a merchant's local SQLite file; never alters POS `WL2` Ed25519 keys. |
| **MARHABA STORE** | Next.js + TypeScript (SSR/ISR) | Tenant-branded storefront (`https://{slug}.marhaba.com`), SEO, multi-image galleries, cart, Germany-ready checkout (`EUR`, COD/Bank Transfer, manual shipping), order tracking. Works even when POS is offline/closed. | Never exposes cross-tenant data; never trusts browser-supplied tenant IDs; never exposes non-EUR currencies in Wave 1. |
| **MERCHANT DASHBOARD** | Next.js + TypeScript | Remote order monitoring, online store branding/settings, online product descriptions/images/SEO/promotions, inventory visibility, payment/settlement tracking, subscription management. | Must NOT become a competing POS; operational POS changes route through explicit sync workflows. |
| **MARHABA ADMIN** | Next.js + TypeScript (Separate origin/auth) | Platform owner management: merchants, stores, EUR plans, billing, suspension/activation, quotas, audit logs, system health, UI translations. | Strictly separated from merchant sessions; MFA mandatory; every action audited. |

---

## 3. Multi-Tenant Isolation & Subdomain Architecture (`OQ-07`)

Every merchant is an isolated tenant identified by `merchant_id` (UUIDv7). Every storefront belongs to exactly one merchant (`store_id` → `merchant_id`).

### A. Wave 1 Subdomain Routing & Wildcard TLS
- **Storefront URL Pattern:** `https://{slug}.marhaba.com` (automatic provisioning on store creation).
- **Reserved Slugs Blocklist:** `www`, `api`, `app`, `admin`, `auth`, `cdn`, `static`, `mail`, `status`, `support`, `docs`, `marhaba`, `billing`, `pos` are strictly reserved and blocked from merchant registration.
- **Wildcard TLS:** Managed wildcard TLS certificate (`*.marhaba.com`) terminated at the edge reverse proxy with HTTPS enforcement and HSTS.
- **Subdomain Takeover Protection:**
  - Suspended or deleted store slugs enter a mandatory **cooldown/tombstone state** and are NEVER immediately recycled to another merchant.
  - Unmapped `*.marhaba.com` hosts return a generic `404` directly at the edge/app without exposing tenant metadata or allowing dangling CNAME claims.
- **Deferred Custom Domain Architecture (Post-Wave 1):**
  - `store_domains` table is preserved in the schema for future `https://www.merchant-domain.com` support, but custom-domain endpoints, Cloudflare for SaaS, and Caddy/ACME on-demand TLS are **explicitly deferred** until after Wave 1.
  - Future activation will require: DNS `TXT` ownership verification prior to routing, `CAA`/ACME validation, strict host-header allowlisting against verified DB records, and automated certificate revocation on domain removal.

### B. Defense-in-Depth Isolation Layers
1. **Server-Side Host Resolution:** Storefront requests resolve `(store_id, merchant_id)` strictly from the verified HTTP `Host` header — never from client query parameters or request bodies.
2. **Authenticated Context Derivation:** Merchant Dashboard JWTs validate `(user_id, merchant_id)` via `merchant_members`. POS Sync tokens bind strictly to `(merchant_id, store_id, device_id)`.
3. **PostgreSQL Row-Level Security (RLS):** Every merchant-owned table carries `merchant_id UUID NOT NULL` with `FORCE ROW LEVEL SECURITY` policies bound to `SET LOCAL app.current_merchant_id = '<uuid>'`.
4. **Object Storage Isolation (S3):** Strict key prefix `tenants/{merchant_id}/stores/{store_id}/...` with short-lived pre-signed URLs, MIME/size/quota checks, and EXIF stripping.
5. **Automated Cross-Tenant CI Tests:** Every protected API route and storefront host check is covered by negative cross-tenant tests.

---

## 4. Database Entity Relationship Diagram (MARHABA CLOUD PostgreSQL)

> [!NOTE]
> All monetary columns use `NUMERIC(14, 2)` (or `NUMERIC(14, 4)` for intermediate tax precision) paired with ISO-4217 `currency_code CHAR(3)` (restricted to `'EUR'` in Wave 1 via configuration/validation, while remaining schema-extensible).

```mermaid
erDiagram
    users ||--o{ merchant_members : belongs_to
    merchants ||--o{ merchant_members : has
    merchants ||--o{ stores : owns
    merchants ||--o{ subscriptions : subscribes
    subscription_plans ||--o{ subscriptions : defines
    merchants ||--o{ licenses : tracks_pos_licenses
    stores ||--o{ store_domains : maps_to

    merchants ||--o{ product_categories : owns
    merchants ||--o{ products : owns
    product_categories ||--o{ products : categorizes
    products ||--o{ product_images : has
    products ||--o{ inventory_snapshots : tracks

    merchants ||--o{ customers : owns
    customers ||--o{ delivery_addresses : has
    stores ||--o{ orders : receives
    customers ||--o{ orders : places
    orders ||--o{ order_items : contains
    orders ||--o{ order_status_history : audits
    orders ||--o{ payment_ledger_entries : tracks_payments_and_settlements
    stores ||--o{ shipping_zones : defines

    stores ||--o{ sync_devices : pairs
    sync_devices ||--o{ sync_events : exchanges
    sync_devices ||--o{ sync_cursors : tracks
    merchants ||--o{ audit_logs : logs
    merchants ||--o{ notifications : receives
```

### Cloud Payment & Settlement Ledger (`payment_ledger_entries`) — `OQ-04`
A dedicated, immutable-append financial ledger decoupled from POS's local `sales.payment_method` constraint:
- `id (UUID)`, `merchant_id`, `store_id`, `order_id (UUID FK)`, `pos_sale_id (BIGINT, nullable)`, `pos_invoice_number (TEXT, nullable)`
- `payment_method` (`cod`, `bank_transfer`, future online gateways)
- `payment_provider` (`manual_cod`, `manual_bank_transfer`, future provider slug)
- `payment_status` (`PENDING`, `AUTHORIZED`, `PAID`, `AWAITING_COLLECTION`, `FAILED`, `PARTIALLY_REFUNDED`, `REFUNDED`, `VOIDED`)
- `collection_channel` (`ONLINE_PREPAID`, `COURIER_COD`, `IN_STORE_PICKUP_CASH`, `IN_STORE_PICKUP_CARD`, `BANK_TRANSFER`)
- `settlement_status` (`UNSETTLED`, `PENDING_REMITTANCE`, `SETTLED`, `RECONCILED`)
- `refund_status` (`NONE`, `PENDING`, `PARTIAL`, `COMPLETED`)
- `amount (NUMERIC(14,2))`, `currency_code (CHAR(3), 'EUR' in Wave 1)`, `transaction_reference (TEXT)`
- `collected_at (TIMESTAMPTZ)`, `settled_at (TIMESTAMPTZ)`, `created_at`

**Financial Accounting Separation:**
- **Prepaid Online Orders (e.g., Bank Transfer verified):** Marked `PAID` + `ONLINE_PREPAID` / `BANK_TRANSFER` in Cloud. **Zero physical cash-drawer inflow** is recorded in POS; POS reconciliation recognizes it as an external/prepaid settlement so revenue is never double-counted.
- **Cash on Delivery (COD):** Marked `AWAITING_COLLECTION` until cash/card is actually collected. **Never** automatically recorded as customer credit/debt. Collection and courier/handover settlement are recorded explicitly.
- **Financial Reports:** Always distinguish *(1) Gross/Net Sales*, *(2) Collected Payments*, *(3) Pending COD Collections*, *(4) Refunds*, and *(5) External Prepaid Settlements*.

---

## 5. Synchronization Architecture & Device Model (`OQ-05`)

### A. Wave 1 Single Primary POS Device Model (Multi-Device Extensible)
- Wave 1 enforces **at most 1 active primary `sync_device` per `store_id`** (enforced by plan entitlement and unique partial index on `sync_devices(store_id) WHERE status = 'ACTIVE' AND is_primary = true`).
- Every device still registers with a unique `device_id (UUID)`, `pos_machine_id (WLP-...)`, scoped revocable token, `sync_epoch`, `last_heartbeat_at`, and `last_sync_at`.
- Multi-PC stock conflict merging is **not** built in Wave 1, but all APIs and `sync_events` carry `device_id` so multi-device support can be enabled in a future phase without breaking contracts.

### B. Transactional Outbox & Field Ownership
- **POS → Cloud:** Local mutations write to SQLite `cloud_sync_outbox` in the same transaction; worker pushes batches with `event_id` + `Idempotency-Key`.
- **Cloud → POS:** Orders, cancellations, and catalog edits write to PostgreSQL `sync_events`; POS pulls incrementally via `sync_cursor` (accelerated by SSE hints when online, durably queued when POS is closed).
- **Field Ownership:** POS owns SKU, barcode, cost price, physical stock, POS tax rate, `track_stock`, and local sales. Cloud/Dashboard owns `online_title`, rich description, multi-image gallery, SEO fields, `is_published_online`, and online promotions. Shared fields (`sale_price`) raise explicit `CONFLICT` records on concurrent edits.
- **Inventory Formula & Offline Safeguards:**
  - If `track_stock == False`: available while `is_published_online == True`.
  - If `track_stock == True`: $\text{Available Online Stock} = \min(\max(0, \text{Physical} - \text{Reserved} - \text{Safety}),\; \text{Max Online Allocation})$ (ignoring cap when `Max Online Allocation` is null).
  - Configurable reservation expiry, `last_pos_sync_at` freshness tracking, stale warnings, optional checkout pause, and `sync_epoch` drift detection for `.mpbak` backup restores.

---

## 6. Online Order Lifecycle & Dispatch/Handover Sale Conversion (`OQ-03`)

```mermaid
stateDiagram-v2
    [*] --> NEW : Customer submits checkout (reserves online stock)
    NEW --> RECEIVED_BY_POS : POS pulls order & acknowledges receipt
    NEW --> CANCELLED : Cancelled before POS acceptance (releases reservation; NO POS sale)

    RECEIVED_BY_POS --> ACCEPTED : Merchant accepts in POS (confirms stock reservation; NO POS sale yet)
    RECEIVED_BY_POS --> REJECTED : Merchant rejects in POS (releases reservation; NO POS sale)
    RECEIVED_BY_POS --> CANCELLED : Cancelled before dispatch (releases reservation; NO POS sale)

    ACCEPTED --> PROCESSING : Merchant prepares/picks items (stock remains reserved)
    ACCEPTED --> CANCELLED : Cancelled pre-dispatch (releases reservation; NO POS sale)

    PROCESSING --> READY_FOR_SHIPPING : Packed for delivery OR ready for in-store pickup
    PROCESSING --> CANCELLED : Cancelled pre-dispatch (releases reservation; NO POS sale)

    READY_FOR_SHIPPING --> SHIPPED : [SALE CONVERSION — SHIPPED] Dispatch confirmed -> POS creates sale & invoice ONCE (client_tx_id), deducts physical stock, clears reservation
    READY_FOR_SHIPPING --> DELIVERED : [SALE CONVERSION — PICKUP] Direct customer handover confirmed -> POS creates sale & invoice ONCE (client_tx_id), deducts physical stock, records handover payment
    READY_FOR_SHIPPING --> CANCELLED : Cancelled pre-dispatch/handover (releases reservation; NO POS sale)

    SHIPPED --> DELIVERED : Delivery confirmed (COD courier remittance tracked in Payment Ledger)
    DELIVERED --> REFUNDED : Post-dispatch return/refund -> explicit reversal & refund ledger entry
    CANCELLED --> REFUNDED : Prepaid cancelled order refunded in Payment Ledger
    REJECTED --> REFUNDED : Prepaid rejected order refunded in Payment Ledger
```

### Explicit Separation of Financial Events
1. **Order Placement (`NEW`):** Creates durable Cloud order + soft stock reservation + pending `payment_ledger_entries` record. **No POS sale.**
2. **Order Acceptance (`ACCEPTED`):** Merchant confirms ability to fulfill; stock reservation is confirmed in Cloud & locally in POS. **No POS sale or invoice created yet.**
3. **Dispatch Confirmation (`SHIPPED`) or Pickup Handover (`DELIVERED` for `fulfillment_type = PICKUP`):** **The single authoritative POS sale-conversion event.** POS creates the `sales` invoice exactly once (anchored by `sales.client_tx_id = "online_order:<cloud_order_uuid>"`), deducts `products.current_stock`, releases the reservation, and pushes `pos_sale_id` + `pos_invoice_number` back to Cloud.
4. **Pre-Dispatch Cancellation (`CANCELLED` / `REJECTED`):** Releases reserved stock cleanly without ever creating a POS invoice. If prepaid, triggers a refund workflow in the Cloud Payment Ledger.
5. **Post-Dispatch Return/Refund (`REFUNDED`):** Uses an explicit return/reversal workflow (`sale_returns` in POS + refund entry in Cloud Payment Ledger), preserving original historical invoices immutably.

---

## 7. Germany-First Wave 1 Localization, Tax, Payments & Shipping (`OQ-02`, `OQ-06`, `OQ-08`)

- **Wave 1 Market & Locale:** Germany (`DE`), `EUR` (€) only, `Europe/Berlin`, default locale `de-DE` (`1.234,56 €`). No `DZD` or `USD` exposed in Wave 1.
- **Languages:**
  - **Web (Storefront, Merchant Dashboard, Admin):** Shared Next.js i18n framework with **German (`de`)** default + `en`, `fr`, `ar` (RTL), architecturally ready to add `es` and future locales.
  - **Desktop POS:** Keeps existing `de`, `en`, `fr`, `ar` in Wave 1 (no Spanish added to POS).
- **Tax Engine:** Supports configurable product-level German VAT (`19%` standard, `7%` reduced, `0%` exempt/special cases, plus `KLEINUNTERNEHMER_19` §19 UStG mode). Never auto-applies 19% blindly; persists immutable net/tax/gross snapshots per order and line item.
- **Wave 1 Checkout Providers (`OQ-06`):**
  - Payments: **Cash on Delivery (COD)** and **Bank Transfer** only. No Stripe/PayPal/Mollie in Phase 1.
  - Shipping: **Manual merchant-managed shipping** (configurable German delivery zones, configurable shipping prices, manual dispatch & tracking reference) + **In-Store Pickup**.
  - Provider-independent `PaymentProvider` and `ShippingProvider` interfaces are built in Phase 3 so verified gateways/carriers can be added later without refactoring core order logic.
- **Compliance Boundary:** Germany-only scope does **not** by itself establish legal/tax compliance. Formal German legal, GoBD/tax, GDPR, Impressum, and Widerrufsrecht review is required before commercial launch.

---

## 8. Security & Deployment Architecture

- **Transport & Auth:** TLS 1.3 everywhere, wildcard TLS on `*.marhaba.com`, HSTS, Argon2id password hashing, 15-min JWT + rotating `HttpOnly`/`Secure` refresh cookies, mandatory TOTP MFA for Super-Admin, optional MFA for Merchants, scoped `device_id` tokens for POS.
- **Deployment (Modular Monolith — EU-Central / Frankfurt):**
  - Edge Reverse Proxy (wildcard TLS, WAF, rate limiting)
  - Next.js Web Tier (Storefront + Dashboard + Admin)
  - FastAPI Modular Monolith API Tier + Background Worker Tier
  - Managed PostgreSQL 16 (Primary + Standby, PITR WAL archiving, daily encrypted backups, quarterly restore drills)
  - Managed Redis + S3-Compatible Object Storage (versioned, CDN-fronted media)
