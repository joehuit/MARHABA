# MARHABA PLATFORM — Local Setup, PostgreSQL RLS & Troubleshooting Guide

> **Local-Only Notice:** This platform is configured strictly for local Windows development (`localhost`). No VPS deployment, public DNS, real payment gateways, or external CDNs are used.

---

## 1. Prerequisites (Windows)
- **Python 3.12+** (tested on Python 3.14.5)
- **Node.js 20+** (tested on Node v24.19.0)
- **PostgreSQL 16** (recommended for full Row-Level Security enforcement)

---

## 2. Local PostgreSQL 16 Setup (Including Non-Superuser RLS Role)

PostgreSQL superusers bypass Row-Level Security by default. Always connect the FastAPI application using a dedicated **non-superuser** role (`marhaba_app`):

```sql
-- Run as postgres superuser in psql / pgAdmin:
CREATE ROLE marhaba_app WITH LOGIN PASSWORD 'CHANGE_ME_LOCAL_DEV' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE marhaba_cloud_dev OWNER marhaba_app;
\c marhaba_cloud_dev
GRANT ALL PRIVILEGES ON SCHEMA public TO marhaba_app;
```

Then copy `backend\.env.example` → `backend\.env` and set:
```env
DATABASE_URL=postgresql+psycopg://marhaba_app:CHANGE_ME_LOCAL_DEV@127.0.0.1:5432/marhaba_cloud_dev
JWT_SECRET_KEY=<generate 48+ random chars>
```

---

## 3. Dependency Installation

```powershell
# Backend
cd backend
python -m pip install -r requirements.txt

# Frontend
cd ..\frontend
npm.cmd install
```

---

## 4. Starting & Stopping Locally

- **Start entire platform:** Double-click or run `START_MARHABA_PLATFORM.bat`
- **Stop only platform processes:** Run `STOP_MARHABA_PLATFORM.bat`
- **Initialize/migrate DB + demo seed only:** `scripts\init_db.bat --seed`
- **Health check:** `powershell -ExecutionPolicy Bypass -File scripts\health_check.ps1`

### Local URLs
| Product | Local URL |
| :--- | :--- |
| Public Corporate Website | `http://localhost:3000` |
| Merchant Dashboard | `http://localhost:3000/app` |
| Independent Demo Storefront 1 | `http://berliner-kaffee.localhost:3000` (or `http://localhost:3000/s/berliner-kaffee`) |
| Independent Demo Storefront 2 | `http://nordlicht-home.localhost:3000` (or `http://localhost:3000/s/nordlicht-home`) |
| MARHABA ADMIN | `http://localhost:3000/admin` |
| MARHABA CLOUD API Docs | `http://127.0.0.1:8000/api/docs` |

### Local Demo Credentials (Created by `seed_demo.py`)
- **Merchant 1:** `merchant@marhaba-demo.de` / `MerchantMarhaba2026!`
- **Merchant 2:** `nordic@marhaba-demo.de` / `MerchantMarhaba2026!`
- **Platform Admin:** `admin@marhaba-demo.de` / `AdminMarhaba2026!`

---

## 5. Running Automated Tests

### Offline Unit & Integration Suite (SQLite + PostgreSQL RLS DDL Verification)
```powershell
cd backend
$env:PYTHONPATH="."
python -m pytest tests -v
```

### Live PostgreSQL Row-Level Security (RLS) Integration Suite
```powershell
cd backend
$env:PYTHONPATH="."
$env:TEST_DATABASE_URL="postgresql+psycopg://marhaba_app:CHANGE_ME_LOCAL_DEV@127.0.0.1:5432/marhaba_cloud_dev"
python -m pytest tests -v
```

---

## 6. Troubleshooting
- **PowerShell blocks `npm`:** Use `npm.cmd` instead of `npm` when Windows ExecutionPolicy restricts `.ps1` scripts.
- **PostgreSQL not installed locally:** Install PostgreSQL 16 from postgresql.org or run a local Docker container (`docker run --name marhaba-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16`), then create the `marhaba_app` non-superuser role above. Do **not** use SQLite in staging or production.
- **Subdomain `*.localhost` in older browsers:** Modern Chromium/Edge/Firefox resolve `*.localhost` to `127.0.0.1` automatically; as a direct fallback, every storefront is also reachable at `http://localhost:3000/s/<slug>`.
