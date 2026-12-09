@echo off
setlocal
set "BACKEND=%~dp0..\backend"
pushd "%BACKEND%"
set "PYTHONPATH=."
echo Running Alembic migrations (upgrade head)...
python -m alembic upgrade head
if errorlevel 1 (
    echo [ERROR] Migration failed. Check DATABASE_URL in backend\.env.
    popd
    exit /b 1
)
if /I "%1"=="--seed" (
    echo Seeding deterministic local demo data...
    python scripts\seed_demo.py
)
popd
echo [OK] Database ready.
endlocal
