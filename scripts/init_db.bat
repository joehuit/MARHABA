@echo off
setlocal
set "BACKEND=%~dp0..\backend"
pushd "%BACKEND%"
set "PYTHONPATH=."
python -m alembic upgrade head
if errorlevel 1 (echo [ERROR] Migration failed. & popd & exit /b 1)
if /I "%1"=="--seed" python scripts\seed_demo.py
popd
echo [OK] Database ready.
endlocal
