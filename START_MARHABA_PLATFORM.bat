@echo off
setlocal enabledelayedexpansion
title MARHABA PLATFORM — Local Startup
set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "PIDFILE=%ROOT%.marhaba_pids"

echo ============================================================
echo   MARHABA PLATFORM — Local-First Development Startup
echo ============================================================

where python >nul 2>&1 || (echo [ERROR] Python is not installed or not in PATH. & exit /b 1)
where node >nul 2>&1 || (echo [ERROR] Node.js is not installed or not in PATH. & exit /b 1)

if not exist "%BACKEND%\.env" (
    echo [INFO] Creating backend\.env from .env.example for local development...
    copy /Y "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
)

echo [1/4] Applying Alembic database migrations...
pushd "%BACKEND%"
set "PYTHONPATH=."
python -m alembic upgrade head
if errorlevel 1 (
    echo [ERROR] Database migration failed. Verify PostgreSQL is running and DATABASE_URL in backend\.env is valid.
    popd
    exit /b 1
)
echo [2/4] Ensuring local demo seed data (idempotent)...
python scripts\seed_demo.py
popd

if exist "%PIDFILE%" del /F /Q "%PIDFILE%" >nul 2>&1

echo [3/4] Starting MARHABA CLOUD Backend on http://127.0.0.1:8000 ...
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$p = Start-Process -FilePath 'python' -ArgumentList '-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000' -WorkingDirectory '%BACKEND%' -PassThru; Write-Output $p.Id"`) do (
    echo BACKEND_PID=%%P>>"%PIDFILE%"
)

echo [4/4] Starting MARHABA Web App on http://localhost:3000 ...
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$p = Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev' -WorkingDirectory '%FRONTEND%' -PassThru; Write-Output $p.Id"`) do (
    echo FRONTEND_PID=%%P>>"%PIDFILE%"
)

timeout /t 4 /nobreak >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%scripts\health_check.ps1"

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
