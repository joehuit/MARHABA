@echo off
setlocal
title MARHABA PLATFORM - Local Startup
set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
echo ============================================================
echo   MARHABA PLATFORM - Local-First Development Startup
echo ============================================================
where python >nul 2>&1 || (echo [ERROR] Python is not installed or not in PATH. & exit /b 1)
where node >nul 2>&1 || (echo [ERROR] Node.js is not installed or not in PATH. & exit /b 1)
if not exist "%BACKEND%\.env" (
  echo [INFO] Creating backend\.env from .env.example...
  copy /Y "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
)
echo [1/4] Applying Alembic database migrations...
pushd "%BACKEND%"
set "PYTHONPATH=."
python -m alembic upgrade head
if errorlevel 1 (echo [ERROR] Database migration failed. & popd & exit /b 1)
echo [2/4] Ensuring local demo seed data...
python scripts\seed_demo.py
popd
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%scripts\start_services.ps1"
echo.
echo ============================================================
echo   MARHABA PLATFORM LOCAL URLs
echo   - Public Website:      http://localhost:3000
echo   - Merchant Dashboard:  http://localhost:3000/app
echo   - Demo Storefront:     http://berliner-kaffee.localhost:3000
echo                          (or http://localhost:3000/s/berliner-kaffee)
echo   - MARHABA ADMIN:       http://localhost:3000/admin
echo   - Backend API Docs:    http://127.0.0.1:8000/api/docs
echo   Stop safely with:      STOP_MARHABA_PLATFORM.bat
echo ============================================================
endlocal
