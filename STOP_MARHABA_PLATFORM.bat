@echo off
setlocal enabledelayedexpansion
set "ROOT=%~dp0"
set "PIDFILE=%ROOT%.marhaba_pids"

if not exist "%PIDFILE%" (
    echo [INFO] No .marhaba_pids file found. No MARHABA platform processes tracked.
    exit /b 0
)

echo Stopping MARHABA PLATFORM processes started by START_MARHABA_PLATFORM.bat...
for /f "usebackq tokens=1,2 delims==" %%K in ("%PIDFILE%") do (
    if not "%%L"=="" (
        echo   Stopping %%K (PID %%L)...
        taskkill /PID %%L /T /F >nul 2>&1
    )
)

del /F /Q "%PIDFILE%" >nul 2>&1
echo [OK] MARHABA PLATFORM stopped cleanly. Unrelated processes were not touched.
endlocal
