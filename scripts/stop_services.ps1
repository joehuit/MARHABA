$ErrorActionPreference = "SilentlyContinue"
$Root = Split-Path -Parent $PSScriptRoot
$PidFile = Join-Path $Root ".marhaba_pids"

if (-not (Test-Path $PidFile)) {
    Write-Host "[INFO] No .marhaba_pids file found. No MARHABA platform processes tracked."
    exit 0
}

Write-Host "Stopping MARHABA PLATFORM processes started by START_MARHABA_PLATFORM.bat..."
foreach ($line in Get-Content $PidFile) {
    if ($line -match "^(BACKEND_PID|FRONTEND_PID)=(\d+)$") {
        $label = $Matches[1]
        $targetPid = [int]$Matches[2]
        Write-Host "  Stopping $label (PID $targetPid)..."
        cmd /c "taskkill /PID $targetPid /T /F >nul 2>&1"
    }
}
Remove-Item -Force $PidFile -ErrorAction SilentlyContinue
Write-Host "[OK] MARHABA PLATFORM stopped cleanly. Unrelated processes were not touched."
