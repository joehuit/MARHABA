# Deliverable A — Existing MARHABA POS Technical Audit

**Audit Mode:** Strictly Read-Only Inspection  
**Inspected Source Path:** `C:\Users\youcef djamel hadjab\.gemini\antigravity\scratch\marketpro-german-whitelabel`  
**Active Brand Profile:** `marhaba` (`product_id: MARHABA_POS_V2`, `version: 2.0.0`)  
**Known Installer Artifact:** `dist_release/marhaba/output/MARHABA_Setup_v2.0.0.exe` (35,000,606 bytes — untouched)  
**Database Verification Status:** No live or sample `.db` file was present in `clean_customer_sim/` or `backups/`. Schema and migration findings below are verified directly from `workspace/backend/database/schema.sql`, `migrations.py`, `connection.py`, models, and services. *(Per `OQ-01` resolution on 2026-12-08, live/sanitized DB verification is formally deferred to a pre-Phase-4 gate and is not a Phase 1 blocker.)*

---

## 1. Actual Source Tree

The MARHABA POS codebase is structured as a single-machine local web application wrapped in a native Windows C# WebView2 host, with white-label brand profiles driving runtime identity, ports, paths, tax defaults, and installer metadata:

```text
marketpro-german-whitelabel/
├── dist_release/marhaba/          # Staged release build + marhaba.iss + output/MARHABA_Setup_v2.0.0.exe
├── owner_license_vault/           # Owner-only Ed25519 signing tools (NOT inspected for private keys)
└── workspace/
    ├── backend_entry.py           # PyInstaller entry point launching Uvicorn + FastAPI
    ├── branding/
    │   ├── active_brand.json      # Active profile copy (currently: brand_id = "marhaba")
    │   └── profiles/marhaba/
    │       ├── brand.json         # MARHABA identity, runtime, tax, theme, Ed25519 public key, installer config
    │       └── assets/            # Logos, icons, Inno Setup wizard banners
    ├── desktop/
    │   ├── launcher.cs            # C# WinForms + WebView2 desktop host (compiles to MARHABA.exe)
    │   └── webview2_libs/         # Microsoft.Web.WebView2.* + WebView2Loader.dll
    ├── backend/
    │   ├── main.py                # FastAPI app, 20 API routers, static mounts, SPA fallback
    │   ├── config.py              # Profile-driven paths (%APPDATA%\MARHABA_POS), ports, secret.key
    │   ├── branding.py            # Active brand loader & public payload builder
    │   ├── api/                   # 20 FastAPI routers (auth, products, inventory, sales, purchases,
    │   │                          #   customers, suppliers, cash, expenses, reports, settings,
    │   │                          #   backup, mobile, sync, repairs, tax_and_audit, users, roles,
    │   │                          #   categories, brands)
    │   ├── database/
    │   │   ├── connection.py      # sqlite3 connection factory (WAL, foreign_keys=ON, busy_timeout=5000)
    │   │   ├── schema.sql         # Base schema (28 tables + indexes)
    │   │   ├── schema_sql.py      # Embedded fallback schema string for frozen PyInstaller builds
    │   │   ├── migrations.py      # Sequential versioned migrations (v1 through v15)
    │   │   ├── transactions.py    # TransactionManager atomic context manager
    │   │   ├── integrity.py       # Live SQLite backup/restore (.mpbak bundle)
    │   │   └── seed.py            # Initial roles, default admin, settings seeding
    │   ├── models/                # Pydantic request/response models (14 modules)
    │   ├── services/              # Business logic services (24 modules incl. sales, inventory, tax,
    │   │                          #   licensing, auth, token, sync, audit, invoice_print, barcode)
    │   ├── locales/               # Backend translations: ar.json, de.json, en.json, fr.json
    │   └── utils/                 # date_filters.py, i18n.py
    ├── frontend/
    │   ├── index.html             # Desktop SPA shell
    │   ├── mobile.html            # Local LAN mobile companion UI (/mobile)
    │   ├── css/                   # tailwind.css, style.css, marhaba-theme.css
    │   ├── js/
    │   │   ├── app.js, api.js, i18n.js
    │   │   └── screens/           # 17 screen modules (pos, counter, products, inventory, sales,
    │   │                          #   purchases, customers, suppliers, debts, cash, expenses,
    │   │                          #   repairs, reports, dashboard, users, settings, backup)
    │   └── locales/               # Frontend translations: de, en, fr, ar (+ phrase maps)
    └── tools/
        └── build_release.py       # Automated 4-stage Windows release builder (PyInstaller + csc + Inno Setup 6)
```

---

## 2. Technology Stack

| Layer | Technology / Implementation | Details |
| :--- | :--- | :--- |
| **Desktop Host** | C# (.NET Framework 4.x `csc.exe`) + WinForms + **Microsoft Edge WebView2** | Compiled to `MARHABA.exe` (82,944 bytes). Renders `http://127.0.0.1:8992`. |
| **Local Backend** | **Python + FastAPI + Uvicorn** (frozen via PyInstaller `--onedir --noconsole`) | Compiled to `MARHABABackend.exe` (12.47 MB). Binds `0.0.0.0:8992` (LAN-accessible for `/mobile`). |
| **Database** | **SQLite 3** (`sqlite3` stdlib — no ORM) | `%APPDATA%\MARHABA_POS\marhaba_pos.db`. WAL mode, `foreign_keys=ON`, `synchronous=NORMAL`, `busy_timeout=5000ms`. |
| **Frontend UI** | **Vanilla JavaScript SPA** + Tailwind CSS + `marhaba-theme.css` | Served directly by FastAPI with `NoCacheStaticFiles`. 4 languages (`de`, `en`, `fr`, `ar` with RTL). |
| **PDF / Printing** | ReportLab (`reportlab.graphics.barcode`) + HTML thermal/A4 templates | Supports 80mm, 58mm, and A4 invoices with Unicode (`ÄÖÜäöüß €`) and RTL. |
| **Cryptography** | `cryptography` (`Ed25519PublicKey`) + `hashlib` (`pbkdf2_hmac` SHA-256) + `hmac` | Offline license verification, password hashing, and local HS256 JWT sessions. |
| **Installer** | **Inno Setup 6** (`ISCC.exe`) | Per-user install (`PrivilegesRequired=lowest`) to `{localappdata}\Programs\MARHABA`. |

---

## 3. Application Startup & Lifecycle

1. **Launch (`MARHABA.exe` / `launcher.cs`):**
   - Loads `branding/active_brand.json` (defaults to `brand_id = "marhaba"`, `port = 8992`, `appdata_dir_name = "MARHABA_POS"`).
   - Acquires global OS mutex `Global\MARHABA_POS_SingleInstance_Mutex` to prevent duplicate desktop instances.
   - Checks `GET http://127.0.0.1:8992/api/health`. If not running:
     - Shows `BrandSplashForm` (MARHABA logo + version + marquee progress bar).
     - Cleans up orphan `MARHABABackend.exe` processes.
     - Ensures Windows Firewall rule `MARHABA Local Server (TCP 8992)`.
     - Spawns `MARHABABackend.exe` (`backend_entry.py`) as a child process and polls `/api/health`.
2. **Backend Startup (`backend_entry.py` → `backend/main.py`):**
   - Resolves `%APPDATA%\MARHABA_POS` (or `MARKETPRO_DATA_DIR` override) and creates subdirectories: `backups/`, `uploads/`, `product_images/`, `logs/`, `temp/`, `cache/`, `updates/`.
   - Generates or loads `%APPDATA%\MARHABA_POS\secret.key` (32-byte hex secret for local JWT signing).
   - Runs `init_database()` (executes pending sequential migrations v1–v15 and ensures baseline seed data).
   - Starts Uvicorn on `0.0.0.0:8992`.
3. **UI Session & Shutdown:**
   - `MARHABA.exe` opens a maximized WebView2 window pointing to `http://127.0.0.1:8992`.
   - When the user closes the window normally (`userClosedNormally == true`), `launcher.cs` terminates the spawned `MARHABABackend.exe` child process cleanly.
   - **Critical Architectural Implication:** When the merchant closes `MARHABA.exe`, the local backend **stops running**. Therefore, MARHABA CLOUD must durably queue all online orders and sync events until the desktop app is reopened (or an optional future background Windows tray/service is introduced).

---

## 4. Authentication, Authorization & Licensing Architecture

### A. Local User Authentication & RBAC
- **Password Storage (`security.py`):** PBKDF2-HMAC-SHA256 with **100,000 iterations** and a per-user 16-byte random hex `salt` (`users.password_hash`, `users.salt`).
- **Session Tokens (`token_service.py`):** Custom HS256 JWT signed with local `%APPDATA%\MARHABA_POS\secret.key`, valid for `SESSION_EXPIRE_HOURS = 24`. Payload: `{user_id, username, role_id, iat, exp}`.
- **RBAC (`auth_service.py`):** Roles stored in `roles` table with JSON permission arrays (`permissions`). Supports per-user overrides via `users.custom_permissions` (added in migration v8). `admin` resolves to `["*"]`.
- **First-Run Setup:** Controlled by `settings.is_production_setup_completed`.

### B. Offline Asymmetric Licensing (`licensing_service.py`) — STRICTLY PROTECTED
- **Mode:** `ed25519` (`offline_only: true`, `trial_days: 14`).
- **Embedded Public Key (Hex, 64 chars):** `78c474356c0800b49cbbc180a4897aad45ebf586d56d422dda9c16bfd0357f5f` (zero private keys in client).
- **Hardware Fingerprint (`Machine ID`):** `WLP-XXXX-XXXX-XXXX-XXXX` derived from `SHA-256(Windows MachineGuid | node | machine | processor | SystemDrive | PRODUCT_ID)`.
- **Token Format:** `WL2.<payload_b64>.<sig_b64>` (URL-safe Base64).
  - Verifies Ed25519 signature over `payload_b64` (ASCII).
  - Verifies `product_id == "MARHABA_POS_V2"`, `brand_id == "marhaba"`, `machine_id == current_mid`, and optional `expires_at` (UTC ISO-8601).
- **4-Way Redundant Persistence:**
  1. `%APPDATA%\MARHABA_POS\license.key` (and `machine.id`)
  2. `%LOCALAPPDATA%\MARHABA_POS\license.key` (and `machine.id`)
  3. Windows Registry `HKCU\Software\MARHABA\POS` (`LicenseKey`, `MachineId`)
  4. SQLite `settings` table (`installed_license_key`, `machine_id`)
- **Protection Boundary:** MARHABA CLOUD subscriptions and desktop device-pairing credentials MUST be completely separate from `WL2` licensing. Never alter the public key, token format, or machine ID derivation.

---

## 5. Database Schema & Migrations Inventory

### A. Schema Overview (29 Tables Total at Migration v15)

| Domain | Tables | Key Characteristics |
| :--- | :--- | :--- |
| **System & Auth** | `schema_migrations`, `roles`, `users`, `settings`, `audit_logs` | Auto-increment `INTEGER` PKs; `settings` is a `key TEXT PRIMARY KEY, value TEXT` KV store. |
| **Catalog** | `categories`, `brands`, `products`, `tax_rates` | `products` has unique `sku`, unique `barcode`, single `image_path`, `cost_price`/`sale_price`/`wholesale_price` (`REAL`), `current_stock` (`REAL`), `min_stock_alert`, `unit`, `track_stock`, `tax_rate`, `tax_class`, `is_active`, `is_archived`. |
| **Inventory** | `inventory_movements`, `stock_adjustments` | Immutable chronological ledger (`purchase`, `sale`, `purchase_return`, `sale_return`, `manual_adjustment`, `damage`, `inventory_audit`) with `quantity_before` / `quantity_after`. |
| **Sales & Returns** | `sales`, `sale_items`, `sale_returns`, `sale_return_items`, `sale_edits` | `sales` has unique `invoice_number` (`INV-SAL-YYYYMMDD-XXXX`), unique nullable `client_tx_id`, historical MwSt snapshot (`pricing_mode`, `tax_mode`, `net_total`, `tax_breakdown_json`), COGS & gross profit. |
| **Parties & Debts** | `customers`, `customer_payments`, `suppliers`, `supplier_payments`, `supplier_receivable_movements` | Tracks `current_balance`, `credit_limit`, `initial_balance`, `receivable_balance`. |
| **Purchases** | `purchases`, `purchase_items` | Supplier invoices with cancellation audit metadata (`cancelled_at`, `cancelled_by`, `cancellation_reason`). |
| **Cash & Expenses** | `cash_registers`, `cash_movements`, `expense_categories`, `expenses` | Cash drawer open/close sessions and cash flow ledger. |
| **Repairs Module** | `repair_orders`, `repair_items`, `repair_history`, `repair_device_images` | Built-in device repair ticket module (independent of e-commerce storefront). |

### B. Migration History (`migrations.py`)
Migrations execute sequentially on startup inside `init_database()`, tracked in `schema_migrations`:
- `v1`: `initial_schema_v1` (core tables & indexes)
- `v2`: `sale_returns_v2`
- `v3`: `customer_enhancements_v3` (`email`, `initial_balance`, `is_archived`, `reference_number`)
- `v4`: `cash_and_expenses_v4`
- `v5`: `reports_performance_indexes_v5`
- `v6`: `counter_categories_sort_order_v6`
- `v7`: `marketpro_profit_permission_and_autoprint_v7`
- `v8`: `commercial_enhancements_v8` (sale cancellation metadata + `users.custom_permissions`)
- `v9`: `track_stock_and_purchase_audit_v9` (`products.track_stock` + purchase cancellation audit)
- `v10`: `sync_and_idempotency_v10` (`sales.client_tx_id` unique partial index + `settings.db_sync_version`)
- `v11`: `supplier_receivables_and_sale_edits_v11`
- `v12`: `stock_adjustments_ledger_v12`
- `v13`: `repair_module_and_store_logo_v13`
- `v14`: `unified_native_repair_and_legacy_import_v14`
- `v15`: `german_mwst_tax_system_v15` (`tax_rates` table + MwSt columns on `products`, `sales`, `sale_items`)

**All future POS integration migrations (Phase 4, `v16+`) MUST follow this exact idempotent, strictly additive pattern (`PRAGMA table_info` checks + `CREATE TABLE IF NOT EXISTS`).**

---

## 6. Core Business Workflows & Critical Findings for Cloud Integration

### A. Product & Inventory Model
- Stock is stored as `products.current_stock` (`REAL`, allowing fractional units like kg/meters).
- `products.track_stock = 0` bypasses stock checks (services/digital goods).
- Negative stock is blocked unless `settings.allow_negative_stock == '1'`.
- Every stock mutation goes through `inventory_service.record_movement()` or `adjust_stock()`, updating `products.current_stock` and appending an immutable `inventory_movements` row inside `TransactionManager.atomic()`.
- **Gap for E-Commerce:** POS tracks only **physical stock** (`current_stock`). It has no concept of `reserved_online_stock`, `safety_stock`, `max_online_allocation`, or `is_published_online`.

### B. Sales, Tax & Payment Workflow (`sales_service.py` + `tax_service.py`)
- **Invoice Numbering:** `INV-SAL-YYYYMMDD-XXXX` (sequential per day).
- **Tax Calculation (`tax_service.py`):** Exact Python `Decimal` (`ROUND_HALF_UP` to `0.01`), supporting `BRUTTO` (VAT-inclusive, default for German retail) and `NETTO` (VAT-exclusive), transaction modes `STANDARD`, `KLEINUNTERNEHMER_19`, `EXEMPT`, and multi-rate lines (`19%`, `7%`, `0%`, or custom). Results are snapshotted immutably on `sales` and `sale_items`.
- **SQLite Type Note:** Monetary columns in SQLite are `REAL` (floating point), though tax calculations use `Decimal` before rounding to 2 decimals.
- **Payment Method Constraint:** `sales.payment_method` enforces `CHECK (payment_method IN ('cash', 'credit', 'partial', 'card'))`.
  - `cash` → increases physical cash register inflow (`actual_cash_inflow = total_amount`).
  - `card` → `actual_cash_inflow = 0.0` (does NOT inflate physical cash drawer).
  - `credit` / `partial` → forbidden for walk-in customers (`"زبون نقدي عام"`), validated against `customers.credit_limit`, updates `customers.current_balance`.
- **Existing Idempotency:** `sales.client_tx_id` already has a `UNIQUE` partial index (`WHERE client_tx_id IS NOT NULL`) used by LAN mobile sync! This is a natural, safe idempotency anchor when converting an accepted cloud online order into a local POS sale (e.g., `client_tx_id = "online_order:<cloud_order_uuid>"`).

### C. Existing Sync vs. Cloud Sync
- `backend/services/sync_service.py` implements **LAN/Wi-Fi Desktop ↔ Mobile sync** only, using a single integer counter `settings.db_sync_version`.
- It has **no** transactional outbox, **no** cloud authentication, **no** global entity UUIDs, and **no** bidirectional conflict resolution.
- The future MARHABA CLOUD desktop integration module must be built as a **separate subsystem** so existing LAN mobile sync continues working untouched.

### D. Backup & Restore (`api/backup.py` + `database/integrity.py`)
- Creates `.mpbak` archive bundles containing a live SQLite backup + `product_images/` inside `%APPDATA%\MARHABA_POS\backups\`.
- **Critical Sync Risk:** If a merchant restores an older `.mpbak` backup, local SQLite rolls back to an older state (older stock levels, missing recent sync cursors/outbox rows). MARHABA CLOUD must detect rollback/divergence via a monotonic device sync epoch and trigger safe reconciliation rather than silently overwriting cloud orders or catalog state.

### E. Packaging & Installation (`tools/build_release.py` + `marhaba.iss`)
- **4-Stage Build:** (1) PyInstaller `--onedir --noconsole` → `MARHABABackend.exe`, (2) `csc.exe` C# compiler → `MARHABA.exe`, (3) clean staging with active brand assets and zero private keys, (4) Inno Setup 6 (`MARHABA_Setup_v2.0.0.exe`, AppId `{A91E4C62-3D74-4F8B-B215-202600000001}`).
- **Upgrade Safety:** Installer installs to `{localappdata}\Programs\MARHABA` and never touches `%APPDATA%\MARHABA_POS\marhaba_pos.db`. `CloseApplications=yes` cleanly closes `MARHABA.exe` and `MARHABABackend.exe` before upgrading binaries.
