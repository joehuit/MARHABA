# Deliverable F — MARHABA PLATFORM Implementation Roadmap (Wave 1: Germany — EUR)

**Execution Principle:** Build sequentially as a modular monolith. Do **not** implement all modules simultaneously. A phase or feature is complete **only** when the full end-to-end business workflow and all mandatory test suites pass.

---

## Wave 1 Scope vs. Deferred Phases

- **Approved for Wave 1 (Phases 1–5):** Germany (`DE`), `EUR` (€) only, `de-DE` (`1.234,56 €`), `Europe/Berlin`, German VAT (`19%`/`7%`/`0%` configurable per product), subdomains (`https://{slug}.marhaba.com` + wildcard TLS), 1 primary POS device per store (`device_id` extensible), COD + Bank Transfer + Manual German Shipping, Cloud Payment & Settlement Ledger, Dispatch/Handover POS sale conversion, Web i18n (`de` primary + `en`/`fr`/`ar`, extensible to `es`), Desktop POS retains 4 languages (`de`/`en`/`fr`/`ar`).
- **Explicitly Deferred (Post-Wave 1):** Custom domains (`www.merchant-domain.com`, Cloudflare for SaaS / ACME on-demand TLS), Stripe/PayPal/Mollie payment gateways, DHL/DPD/carrier shipping APIs, multiple POS PCs per store + multi-PC stock conflict merging, non-EUR currencies (`DZD`/`USD`) & non-DE markets, Spanish (`es`) in Desktop POS.

---

## Phase Overview

```mermaid
flowchart LR
    P0["Phase 0: Discovery & Decisions (Complete)"] --> P1["Phase 1: Cloud Foundation & Merchant Dashboard"]
    P1 --> P2["Phase 2: Multi-Tenant Storefront Engine (Subdomains)"]
    P2 --> P3["Phase 3: Orders, Payment Ledger, Manual Shipping & Admin"]
    P3 --> G4["Pre-Phase-4 Gate: Sanitized POS DB Upgrade Test"]
    G4 --> P4["Phase 4: MARHABA POS Desktop Integration"]
    P4 --> P5["Phase 5: Security Audit, Legal/Tax Review & Germany Pilot"]
```

---

## Phase 1 — Cloud Foundation, Multi-Tenancy & First Merchant Dashboard

### Milestones & Sequence
1. **Cloud Core & Infrastructure Bootstrap:** FastAPI modular monolith skeleton, PostgreSQL 16 + Alembic migrations, Redis, S3-compatible object storage, structured logging, CI test pipeline, `EUR`-only Wave 1 config guard.
2. **Merchant Registration & Authentication:** Argon2id hashing, 15m JWT + rotating refresh cookies, email verification, TOTP MFA, RBAC (`owner`, `admin`, `staff`), rate limiting, `device_id` registry schema (enforcing 1 active primary device/store in Wave 1).
3. **Tenant Isolation Engine:** `merchant_id` scoping middleware, PostgreSQL `FORCE ROW LEVEL SECURITY`, tenant-scoped `audit_logs`.
4. **Store Provisioning (Subdomains First — `OQ-07`):** Automatic `https://{slug}.marhaba.com` provisioning, reserved-slug blocklist, tombstone/cooldown subdomain-takeover protection, German defaults (`DE`, `EUR`, `de-DE`, `Europe/Berlin`), configurable German VAT (`19%`/`7%`/`0%`).
5. **Product Catalog & Category APIs:** CRUD for `product_categories`, `products` (exact `NUMERIC` EUR pricing + product-level VAT rate), `inventory_snapshots` (read + safety/allocation policies).
6. **Storage & Image Management:** Tenant-prefixed S3 pre-signed uploads, MIME/size/quota validation, async WebP/thumbnail worker, EXIF stripping.
7. **First Merchant Dashboard (Next.js + TypeScript):** Shared i18n framework (`de` default + `en`/`fr`/`ar` RTL, extensible to `es`), auth flows, store settings, product catalog & image gallery editor, inventory overview.
8. **Independent Tenant Verification:** End-to-end test with 2+ independent merchant accounts.

### Phase 1 Acceptance Gate
- Unit, integration, and API tests for `/api/v1/auth`, `/merchants`, `/stores`, `/products`, `/inventory`.
- **Tenant Isolation Suite:** Zero cross-tenant leaks across API, PostgreSQL RLS, and S3 prefixes.
- Subdomain reserved-slug & takeover protection tests pass; non-EUR currency requests rejected in Wave 1.
- Clean PostgreSQL migration up/down tests pass.

---

## Phase 2 — MARHABA STORE (Independent Multi-Tenant Storefront Engine)
*Depends on: Phase 1 Gate.*

### Milestones
1. **Subdomain Host Router & Wildcard TLS (`*.marhaba.com`):** Server-side host-to-tenant resolution; unmapped hosts return generic `404`.
2. **Storefront UI (Next.js SSR/ISR):** Responsive mobile/desktop storefront, merchant branding/logo/theme, homepage customization, categories, search/filters, product detail pages with multi-image galleries, German formatting (`1.234,56 €`), Brutto/Netto VAT display, German legal policy pages (Impressum, Datenschutz, AGB, Widerrufsbelehrung), SEO metadata & sitemaps.
3. **Shopping Cart & Stock Freshness UX:** Cart validation, live `available_online_stock`, stale-inventory warning & optional checkout pause when POS sync is stale.
4. **Shared Localization Framework:** German default (`de-DE`), `en`/`fr`/`ar` (RTL) switcher, extensible to `es`; merchant product text never auto-translated.

### Phase 2 Acceptance Gate
- Storefront host-isolation tests (Subdomain A never leaks Subdomain B's catalog, logo, or policies).
- Responsive, RTL (`ar`), German formatting (`1.234,56 €`), and SEO tests pass.
- Storefront operates fully independently while no desktop POS is running.

---

## Phase 3 — Orders, Cloud Payment Ledger, Manual Shipping, Subscriptions & MARHABA ADMIN
*Depends on: Phase 2 Gate.*

### Milestones
1. **Germany-Ready Checkout & Order State Machine (`OQ-03`, `OQ-06`):** Idempotent `POST /storefront/orders`, atomic stock reservation (`SELECT ... FOR UPDATE`), reservation expiry worker, explicit 10-state transition engine supporting both **Shipped Orders** and **In-Store Pickup**, customer order tracking page.
2. **Cloud Payment & Settlement Ledger (`OQ-04`):** `payment_ledger_entries` with provider-independent `PaymentProvider` interface + Wave 1 **COD** and **Bank Transfer** workflows, manual Bank Transfer confirmation, COD collection/remittance recording, explicit refunds, and financial reconciliation reports separating *Sales*, *Collected Payments*, *Pending COD*, *Refunds*, and *External Prepaid Settlements*.
3. **Manual German Shipping (`OQ-06`):** Provider-independent `ShippingProvider` interface + configurable German delivery zones, manual shipping prices (`EUR`), tracking reference entry, and manual dispatch confirmation.
4. **Subscriptions & Entitlements (`EUR`):** Configurable plans (`POS License`, `Store Starter`, `Store Business`, `POS + Store Bundle`) enforcing product/order/storage/user/1-primary-device quotas.
5. **MARHABA ADMIN Dashboard:** Separate MFA-enforced super-admin app for merchant management, store suspension/activation, plan configuration, storage/usage monitoring, audit logs, system health, and UI translations.

### Phase 3 Acceptance Gate
- Concurrency & idempotency tests (duplicate checkout prevention, concurrent stock reservation race).
- State-machine negative tests (invalid transitions rejected; pre-dispatch cancel releases reservation without creating a sale).
- Financial reconciliation tests (prepaid vs COD vs refunds).
- Admin RBAC + MFA enforcement tests (`MerchantUser` tokens strictly rejected with `403`).

---

## Pre-Phase-4 Mandatory Gate — Sanitized POS Database Upgrade Test Procedure (`OQ-01`)
*Must complete before writing any Phase 4 POS integration code to production builds.*

1. Obtain a **sanitized backup or staging copy** of a real MARHABA POS `marhaba_pos.db` (never touch a live customer DB).
2. Snapshot baseline row counts and financial checksums (`SUM(total_amount)` on `sales`, `sale_items`, `customers.current_balance`, `products.current_stock`, `settings.installed_license_key`).
3. Execute automated pre-migration `.mpbak` backup + additive migration `v16`.
4. Verify 100% zero-loss preservation of all historical sales, invoices, customers, products, and offline `WL2` license validation.

---

## Phase 4 — MARHABA POS Desktop Integration (Strictly Additive)
*Depends on: Phase 3 Gate + Pre-Phase-4 Sanitized DB Gate.*

### Milestones
1. **Cloud Sync API & Device Pairing:** `/api/v1/auth/devices/*` (enforcing 1 primary device/store), `/api/v1/sync/*`, SSE wake-up stream, conflict resolution UI.
2. **Additive POS Migration `v16`:** Add `cloud_sync_config`, `cloud_entity_map`, `cloud_sync_outbox`, `cloud_online_orders`, `cloud_stock_reservations`, `cloud_payment_ledger`, and nullable `sales.settlement_channel` (preserving existing `sales.payment_method` CHECK constraint, `WL2` Ed25519 licensing, and all historical data). Clean up hardcoded `"د.ج"` literals in `sales_service.py` error messages.
3. **Dedicated POS Integration Module (`backend/cloud_sync/`):** Non-blocking background sync worker, transactional outbox hooks, durable cursor puller, retry with backoff, `sync_epoch` `.mpbak` rollback drift guard, local counter stock reservation warning (`current_stock - reserved_online_stock`).
4. **POS "Online Store" UI Module:** Native screen matching MARHABA POS theme (`de`/`en`/`fr`/`ar` — no Spanish in Wave 1), order tabs, Windows notifications, Sync Status, Last Sync, Pending Counter, Manual Retry, Connection Diagnostics.
5. **Dispatch / Handover Sale Conversion (`OQ-03`, `OQ-04`):** Create POS `sales` invoice **exactly once** at dispatch confirmation (shipped) or customer handover (pickup) using `sales.client_tx_id = "online_order:<cloud_order_uuid>"`, linking `cloud_payment_ledger` so prepaid orders record zero physical cash inflow and shipped COD never creates customer debt.

### Phase 4 Mandatory Desktop Tests (Section 15)
1. Clean installation test.
2. Existing sanitized merchant database upgrade test (zero historical data altered).
3. Internet disconnected test (local POS fully operational; outbox syncs on reconnect).
4. Desktop application closed test (orders queued in Cloud arrive on reopen).
5. Duplicate order & duplicate dispatch-conversion delivery test (1 invoice max).
6. Restart, crash & `.mpbak` backup-restore `sync_epoch` recovery test.
7. Offline `WL2` Ed25519 license preservation test + Cloud subscription revocation test.

---

## Phase 5 — Security Audit, Legal/Tax Sign-Off & Germany Pilot Launch
*Depends on: Phase 4 Gate.*

### Milestones
1. Security audit (OWASP API Top 10, tenant isolation, subdomain security, rate limits, secret management).
2. PostgreSQL PITR & S3 backup/restore drill in clean staging environment.
3. Multi-merchant load & sync-lag stress testing.
4. **Mandatory German Legal & Tax Compliance Sign-Off (`OQ-02`):** Qualified review of UStG/MwSt, GoBD invoicing/archiving, GDPR (DSGVO), Impressum, Widerrufsbelehrung, and PAngV before commercial launch.
5. Controlled Wave 1 pilot rollout with initial German MARHABA POS merchants.

### Post-Wave-1 Roadmap (Deferred Capabilities)
- **Wave 2A:** Verified German online payment provider (Stripe / PayPal / Mollie after onboarding & compliance review) + automated German carrier integration (DHL / DPD).
- **Wave 2B:** Custom domains (`www.merchant-domain.com`) with DNS TXT verification & automated TLS.
- **Wave 2C:** Multi-device POS support (multiple PCs per store) + multi-country / multi-currency / Spanish POS expansion.
