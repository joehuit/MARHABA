# MARHABA PLATFORM — Phase 0 Documentation Workspace

**Project:** MARHABA International Commerce Ecosystem (Wave 1: Germany — `DE` / `EUR`)  
**Phase:** Phase 0 — Architecture, Discovery & Technical Foundation  
**Status:** All Open Questions (`OQ-01`–`OQ-08`) Resolved — Ready for Formal Phase 0 Approval

> [!IMPORTANT]
> **Strict Isolation & Protection Policy**
> - This repository (`marhaba-platform`) is completely isolated from the existing MARHABA POS source workspace (`marketpro-german-whitelabel`).
> - Zero existing POS source files, installers (`MARHABA_Setup_v2.0.0.exe`), Ed25519 signing keys, WL2 license tokens, or customer SQLite databases were modified during Phase 0.
> - No Phase 1 application code has been implemented yet.

---

## Phase 0 Deliverables Index

| Deliverable | Document | Summary |
| :---: | :--- | :--- |
| **A** | [01_existing_pos_technical_audit.md](docs/phase0/01_existing_pos_technical_audit.md) | Read-only technical audit of existing MARHABA POS v2.0.0 (source tree, stack, SQLite v15 schema, Ed25519/WL2 licensing, sales/tax/inventory engine, lifecycle, packaging). |
| **B** | [02_architecture_documentation.md](docs/phase0/02_architecture_documentation.md) | System architecture, Germany-first Wave 1 topology, multi-tenant RLS isolation, subdomains-first TLS, conceptual ERD with Cloud Payment Ledger, transactional outbox sync, dispatch/handover order lifecycle, and security/deployment architecture. |
| **C** | [03_api_specification.md](docs/phase0/03_api_specification.md) | Versioned REST API specification (`/api/v1/...`) covering Auth, Merchants, Stores, Products, Inventory, Orders, Payment & Settlement Ledger, Sync, Subscriptions, and Super-Admin (distinguishing Wave 1 vs. Deferred endpoints). |
| **D** | [04_data_mapping.md](docs/phase0/04_data_mapping.md) | Exact field-by-field mapping between MARHABA POS SQLite v15 and MARHABA CLOUD PostgreSQL, dispatch/handover sale conversion, Cloud Payment Ledger reconciliation, technical contradictions with POS v2.0.0, and strictly additive Phase 4 migration proposals. |
| **E** | [05_risk_register.md](docs/phase0/05_risk_register.md) | Risk register covering inventory races, reservation-to-dispatch gap, duplicate orders, shipped COD accounting friction, offline sync & `.mpbak` restore drift, subdomain takeover, license safety, tenant isolation, migrations, backups, and German legal/tax review gates. |
| **F** | [06_implementation_roadmap.md](docs/phase0/06_implementation_roadmap.md) | Phased implementation roadmap (Phases 1–5) aligned to Wave 1 Germany-only EUR launch, pre-Phase-4 sanitized DB upgrade test procedure, mandatory test suites, and release gates. |

---

## Official Phase 0 Decision Log (`2026-12-08`)

All eight open questions (`OQ-01`–`OQ-08`) have been formally resolved:

| ID | Topic | Final Status | Approved Decision & Rationale (2026-12-08) |
| :---: | :--- | :--- | :--- |
| **OQ-01** | Live Database Verification | **RESOLVED (Deferred Gate before Phase 4)** | No live DB during Phase 0/1. Continue with verified SQLite `schema.sql` & `migrations.py` (`v1`–`v15`). A sanitized backup/staging copy will be supplied before Phase 4 with a dedicated non-destructive upgrade test procedure. Not a Phase 1 blocker. |
| **OQ-02** | Launch Markets & Billing Currency | **RESOLVED (Wave 1: Germany Only, EUR)** | Wave 1 launches strictly in **Germany (`DE`)**, **`EUR` (€) only**, default language `de-DE` (`1.234,56 €`), timezone `Europe/Berlin`, configurable VAT (`19%` / `7%` / `0%`, no blind 19% auto-apply, immutable historical tax snapshots). No `DZD`/`USD` exposed in Wave 1; schema remains multi-country/multi-currency extensible. Legal/tax review still mandatory before commercial launch. |
| **OQ-03** | Online Order → POS Sale Conversion | **RESOLVED (Dispatch / Handover)** | Order acceptance reserves stock only — **no final POS invoice at acceptance**. Final POS `sales` invoice is created exactly once upon **dispatch confirmation** (shipped orders) or **confirmed handover** (customer pickup), using `sales.client_tx_id` idempotency. Pre-dispatch cancellation releases stock without creating a sale; post-dispatch returns use explicit reversal/refund workflows. |
| **OQ-04** | Online Payment Reconciliation | **RESOLVED (Preserve POS Constraint + Cloud Payment Ledger)** | Keep existing POS `sales.payment_method` CHECK constraint untouched in Phase 1. Introduce a dedicated **Cloud Payment & Settlement Ledger** (`payments` / `settlements`) distinguishing sales, collected payments, pending COD collections, refunds, and external prepaid settlements. Prepaid online orders never create physical cash-drawer inflow; COD is never treated as customer debt/credit. |
| **OQ-05** | Multi-Device POS Installations | **RESOLVED (1 Primary POS/Store in Wave 1)** | Wave 1 enforces **1 registered primary POS device per store** (enforced by subscription/entitlement rules), while building `device_id`-based auth, status, and revocation extensible for future multi-PC setups. No multi-PC stock conflict merging in Wave 1. |
| **OQ-06** | Initial Payment & Shipping Providers | **RESOLVED (COD + Bank Transfer + Manual Shipping)** | Wave 1 supports **Cash on Delivery (COD)**, **Bank Transfer**, and **merchant-managed manual shipping** (configurable German delivery zones, rates, tracking ref, manual dispatch). No Stripe/PayPal/Mollie or carrier APIs in Phase 1; build provider-independent adapter interfaces for later verified integrations. |
| **OQ-07** | Custom Domain TLS Provisioning | **RESOLVED (Subdomains First; Custom Domains Deferred)** | Wave 1 uses `https://{slug}.marhaba.com` with automatic subdomain provisioning, wildcard TLS, tenant isolation, and subdomain-takeover protection. Custom domains (`www.merchant-domain.com`), Cloudflare for SaaS, and Caddy/ACME on-demand TLS are deferred post-Wave 1. |
| **OQ-08** | Spanish Language in Desktop POS | **RESOLVED (Deferred for POS; Keep 4 POS Languages)** | German (`de`) is primary launch language. Desktop POS retains existing `de`, `en`, `fr`, `ar` in Wave 1 (no Spanish added to POS). Platform web localization framework supports adding `es` and future languages cleanly. |

---

## Wave 1 Approved Scope vs. Deferred Capabilities

| Capability Area | Approved for Wave 1 (Germany Launch) | Deferred to Post-Wave 1 Phases |
| :--- | :--- | :--- |
| **Geography & Currency** | Germany (`DE`), `EUR` (€) only, `Europe/Berlin`, German VAT (`19%`/`7%`/`0%`) | Multi-country launch, `DZD`/`USD`/multi-currency storefronts, non-EU tax engines |
| **Storefront Domains** | `https://{slug}.marhaba.com` + wildcard TLS | Custom domains (`www.merchant-domain.com`), automated ACME / Cloudflare for SaaS |
| **Payment Methods** | Cash on Delivery (COD), Bank Transfer, Cloud Payment & Settlement Ledger | Stripe, PayPal, Mollie, Klarna, SEPA Instant gateway integrations |
| **Shipping** | Manual merchant-managed shipping, German zones, flat/table rates, tracking reference | Automated DHL/DPD/Hermes/UPS carrier rate & label APIs |
| **POS Devices** | 1 primary POS PC per store (`device_id` tracked & revocable) | Multiple POS PCs per store + multi-PC stock conflict merging |
| **Languages** | Web (`de` default + `en`, `fr`, `ar` + extensible for `es`); Desktop POS (`de`, `en`, `fr`, `ar`) | Spanish (`es`) in Desktop POS; additional international locales |
| **Live DB Verification** | Verified against `schema.sql` & `migrations.py` (`v1`–`v15`) during Phases 1–3 | Sanitized backup/staging DB upgrade test executed **before Phase 4** |

---

## Technical Contradictions & Friction Points Identified Against Audited POS v2.0.0

Auditing these final decisions against the actual MARHABA POS source code (`marketpro-german-whitelabel/workspace`) surfaced **three concrete technical friction points** that must be handled explicitly in Phase 4 (none block Phase 1):

1. **Shipped COD vs. POS `sales.payment_method` Constraint (`OQ-03` + `OQ-04`):**
   - `sales.payment_method` enforces `CHECK (payment_method IN ('cash', 'credit', 'partial', 'card'))`.
   - In `sales_service.py`: `'cash'` immediately adds `total_amount` to the physical cash register; `'card'` marks `paid_amount = total_amount, remaining_amount = 0`; `'credit'` adds `total_amount` to `customers.current_balance` (customer debt).
   - For **direct customer pickup COD**, payment is collected at handover (`cash` or `card`), so there is no contradiction.
   - For **shipped COD**, creating the POS sale at **dispatch** (before courier remittance) cannot use `'cash'` (false till inflow), cannot use `'credit'` (violates `OQ-04`: *"Do not automatically treat COD as a customer credit sale or debt"*), and using `'card'` would misrepresent uncollected COD as paid card revenue in local POS reports.
   - **Required Phase 4 Design:** Use an additive `cloud_payment_ledger` table + additive `sales` settlement metadata (e.g., `settlement_channel` / `external_payment_status`) in migration `v16` so dispatched online orders record revenue accurately without distorting physical cash drawer balances or customer debt ledgers.
2. **Stock Reservation at Acceptance vs. Sale Creation at Dispatch (`OQ-03`):**
   - POS `products` only stores `current_stock` (`REAL`) with no `reserved_stock` column. Between `ACCEPTED` (stock reserved) and `DISPATCH/HANDOVER` (POS sale deducts `current_stock`), a local cashier could sell reserved units at the counter unless Phase 4 tracks local online reservations in additive tables and warns/guards local POS checkout (`available_local = current_stock - reserved_online_stock`).
3. **Hardcoded `"د.ج"` Currency Strings in POS Validation Errors (`OQ-02`):**
   - While `marhaba/brand.json` already configures `EUR` / `€` / `de-DE` / MwSt `19%/7%/0%`, `sales_service.py` still contains hardcoded `"د.ج"` literals in several Arabic exception strings (lines 273–276, 307–308). Untouched in Phase 0; logged for cleanup in Phase 4.
