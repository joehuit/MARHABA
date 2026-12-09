# MARHABA PLATFORM

**Local-First Multi-Tenant Commerce Ecosystem — Germany Wave 1 (`DE` / `EUR`)**

MARHABA PLATFORM is an integrated retail management and independent e-commerce ecosystem built around a clear commercial principle: **MARHABA POS remains the merchant's primary offline-first desktop system, MARHABA STORE is each merchant's independent online sales channel, and MARHABA CLOUD connects both.**

Unlike a shared marketplace, every merchant receives an isolated storefront, independent branding, dedicated product catalog, isolated customer directory, and tenant-isolated order and payment records.

> **Status:** Complete local-first implementation, verified against local PostgreSQL 16 (`FORCE ROW LEVEL SECURITY`), Playwright end-to-end tests, and 7-viewport multilingual responsive checks (`DE`, `EN`, `FR`, `AR` with RTL). **Local development only — not yet deployed to production.**

---

## Five Connected Products

1. **MARHABA Public Website (`/`, `/platform`, `/pos`, `/store`, `/dashboard-info`, `/features`, `/about`, `/contact`, `/legal/*`)**
   Corporate website introducing the ecosystem with Framer Motion animations (`prefers-reduced-motion` compliant), 4-language switcher, and clearly labeled German legal placeholders.
2. **MARHABA Merchant Dashboard (`/app`)**
   Remote management portal for merchants: KPI overview, Cloud Payment & Settlement Ledger, product & category CRUD with EXIF-stripped image uploads, order lifecycle management (Accept → Ready → Dispatch/Handover → Cancel/Refund), storefront branding & German shipping zones, customer directory, and POS device registry.
3. **MARHABA STORE (`/s/<slug>` and `http://<slug>.localhost:3000`)**
   Independent, mobile-first online storefront per merchant with custom brand colors, category filtering, search, slide-over shopping cart, idempotent checkout (Cash on Delivery & Bank Transfer), and token-protected order tracking.
4. **MARHABA CLOUD (`backend/`)**
   Modular FastAPI backend with SQLAlchemy 2, Alembic migrations, PostgreSQL 16 Row-Level Security (`FORCE ROW LEVEL SECURITY`), JWT access/refresh rotation with replay detection, durable order state machine, stock reservation & release, and tenant-scoped audit logging.
5. **MARHABA ADMIN (`/admin`)**
   Protected platform-owner administration portal for tenant/store activation & suspension, subscription plan foundations (EUR), system health, and platform-wide audit logs.

> **Existing MARHABA POS (Protected Separate Product):** The existing Windows desktop application (`MARHABA_Setup_v2.0.0.exe`, SQLite WAL, Ed25519/WL2 licensing) is strictly isolated and untouched. Desktop synchronization is designed via the documented Phase 4 API contract without modifying the existing POS codebase or keys.

---

## Architecture Overview

- **Multi-Tenant Isolation:** Every tenant-owned table enforces PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` scoped to `app.current_merchant_id`. The application connects using a non-superuser `NOBYPASSRLS` role (`marhaba_app`). Platform admin operations run explicitly under verified admin authorization.
- **Germany Wave 1 Rules:** Country `DE`, Currency `EUR (€)` only, timezone `Europe/Berlin`, configurable German VAT (`19%`, `7%`, `0%`) with immutable tax snapshots on orders, and Wave 1 payment methods (`Cash on Delivery` & `Bank Transfer`) tracked in a separate Cloud Payment Ledger.
- **Order & Inventory Integrity:** Accepting an online order reserves stock without creating a final POS invoice; final sale conversion happens once upon dispatch or customer handover. Pre-dispatch cancellation releases reserved stock automatically. Checkout uses `Idempotency-Key` headers to prevent duplicate orders.
- **Phase 0 Specifications:** Full architecture diagrams, API contracts, data mapping, risk register, and roadmap live in [`docs/phase0/`](docs/phase0/).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons |
| **Backend** | Python 3.14, FastAPI, SQLAlchemy 2, Pydantic v2, Alembic, Uvicorn |
| **Database** | PostgreSQL 16 (22 tables, 2 versioned Alembic migrations, `FORCE ROW LEVEL SECURITY`) |
| **Media Storage** | Local filesystem abstraction (S3-ready interface), Pillow EXIF stripping & MIME validation |
| **Testing** | Pytest, live PostgreSQL 16 RLS tests, Playwright headless Chromium E2E & responsive tests |

---

## Four Supported Languages (+ Arabic RTL)

The entire user interface (Public Website, Auth, Merchant Dashboard, Storefront chrome, and Admin portal) supports:

- **Deutsch (`de`)** — Default launch language (`LTR`)
- **English (`en`)** — `LTR`
- **Français (`fr`)** — `LTR`
- **العربية (`ar`)** — Full `RTL` (`dir="rtl"`, logical CSS layout, directional icon mirroring, `.ltr-isolate` for prices, SKUs, order numbers, and technical IDs)

Features:
- Instant language switching without page reload via the header selector (`Deutsch`, `English`, `Français`, `العربية`).
- Persistent locale preference via `localStorage` and cookie across navigation and browser refresh.
- Direct localized URL support via `?lang=de|en|fr|ar`.
- Merchant-created catalog content (product titles, descriptions, store names) is preserved verbatim and never machine-translated.

---

## Local Installation Requirements

- **OS:** Windows 10 / 11 (PowerShell & `cmd.exe`)
- **Python:** 3.11+ (verified on Python 3.14.5)
- **Node.js:** 20+ (verified on Node.js v24.19.0)
- **PostgreSQL:** 16+ running locally on `127.0.0.1:5432` with a non-superuser role (`NOBYPASSRLS`)

### First-Time Setup

1. **Configure Backend Environment:**
   ```powershell
   copy backend\.env.example backend\.env
   ```
   Edit `backend\.env` with your local PostgreSQL connection string (`DATABASE_URL`) and a local random `JWT_SECRET_KEY`.

2. **Install Backend Dependencies:**
   ```powershell
   pip install -r backend\requirements.txt
   ```

3. **Install Frontend Dependencies & Build:**
   ```powershell
   npm.cmd --prefix frontend install
   npm.cmd --prefix frontend run build
   ```

4. **Initialize Database & Demo Data (Optional — also runs automatically on startup):**
   ```powershell
   scripts\init_db.bat
   ```

---

## Windows Startup & Shutdown Instructions

Run from the repository root:

```bat
START_MARHABA_PLATFORM.bat
```

This script verifies dependencies and PostgreSQL connectivity, applies pending Alembic migrations, seeds deterministic local demo data, starts the FastAPI backend (`127.0.0.1:8000`) and Next.js frontend (`localhost:3000`), and runs readiness health checks.

To stop **only** the backend and frontend processes launched by the startup script (without touching PostgreSQL or unrelated processes):

```bat
STOP_MARHABA_PLATFORM.bat
```

---

## Demo Routes & Local Demo Accounts

| Product | Local URL |
| --- | --- |
| Public Corporate Website | `http://localhost:3000` |
| Merchant Dashboard | `http://localhost:3000/app` |
| Demo Storefront 1 (Path) | `http://localhost:3000/s/berliner-kaffee` |
| Demo Storefront 1 (Subdomain) | `http://berliner-kaffee.localhost:3000` |
| Demo Storefront 2 (Subdomain) | `http://nordic-living.localhost:3000` |
| MARHABA ADMIN | `http://localhost:3000/admin` |
| Backend OpenAPI Docs | `http://127.0.0.1:8000/api/docs` |

**Local Demo Credentials (Seeded by `backend/scripts/seed_demo.py` for local development only):**
- **Merchant:** `merchant@marhaba-demo.de` / `MerchantMarhaba2026!`
- **Platform Admin:** `admin@marhaba-demo.de` / `AdminMarhaba2026!`

---

## Testing Instructions

### 1. Backend & Live PostgreSQL 16 RLS Suite (16 tests)
```powershell
cd backend
$env:TEST_DATABASE_URL="postgresql+psycopg://marhaba_app:<password>@127.0.0.1:5432/marhaba_cloud_test"
python -m pytest tests -v
```

### 2. Frontend TypeScript & Production Build
```powershell
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend run build
```

### 3. Playwright End-to-End & 7-Viewport Multilingual Responsive Tests
Start the platform first (`START_MARHABA_PLATFORM.bat`), then run:
```powershell
python backend\tests\e2e_playwright_journey.py
python backend\tests\e2e_multilingual_responsive.py
```
Stop the platform cleanly afterward with `STOP_MARHABA_PLATFORM.bat`.

---

## Security Notes

- Never commit `.env`, database dumps, private keys, or real customer data. `.gitignore` excludes `.env*`, `.local_pg/`, `backend/storage_data/`, `*.db`, `*.pem`, `*.key`, `.marhaba_pids`, and `reports/`.
- Passwords use `scrypt` hashing; sessions use short-lived JWT access tokens + rotating refresh tokens with family-wide replay revocation.
- Uploaded images are validated by magic bytes and re-encoded via Pillow to strip EXIF metadata.
- Tenant identity is always derived from authenticated membership or server-side subdomain resolution — never trusted from client-supplied tenant IDs.

---

## Current Limitations & Deferred Integrations

- **No Live Payment Gateways (Wave 1):** Stripe, PayPal, and Mollie are intentionally deferred; Wave 1 supports Cash on Delivery (COD) and Bank Transfer via provider-independent interfaces.
- **No Live Shipping Carrier APIs (Wave 1):** Wave 1 uses merchant-managed German shipping zones and manual tracking references.
- **Custom Domains Deferred:** Wave 1 uses wildcard subdomains (`*.marhaba.com` / `*.localhost:3000`); custom domain TLS automation is deferred to a later phase.
- **Desktop POS Integration (Phase 4):** The cloud device registry and sync contracts are ready, while integration inside the existing Windows MARHABA POS is scheduled for Phase 4 after sanitized staging DB verification.
- **German Legal & Tax Review Required:** Impressum, Datenschutzerklärung, Widerrufsbelehrung, PAngV pricing disclosures, and GoBD/tax obligations are placeholders and require qualified German legal and tax counsel before commercial launch.
