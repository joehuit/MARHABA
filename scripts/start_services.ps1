$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"
$PidFile = Join-Path $Root ".marhaba_pids"

if (Test-Path $PidFile) { Remove-Item -Force $PidFile }

Write-Host "[3/4] Starting MARHABA CLOUD Backend on http://127.0.0.1:8000 ..."
$env:PYTHONPATH = $Backend
$be = Start-Process -FilePath "python" -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" -WorkingDirectory $Backend -WindowStyle Hidden -PassThru
Add-Content -Path $PidFile -Value "BACKEND_PID=$($be.Id)"

Write-Host "[4/4] Starting MARHABA Web App on http://localhost:3000 ..."
$nextBin = Join-Path $Frontend "node_modules\next\dist\bin\next"
$feCmd = if (Test-Path (Join-Path $Frontend ".next\BUILD_ID")) { "start" } else { "dev" }
$fe = Start-Process -FilePath "node" -ArgumentList "`"$nextBin`"", $feCmd, "-p", "3000", "-H", "127.0.0.1" -WorkingDirectory $Frontend -WindowStyle Hidden -PassThru
Add-Content -Path $PidFile -Value "FRONTEND_PID=$($fe.Id)"

# Wait up to 25 seconds for both services to become ready
for ($i = 0; $i -lt 25; $i++) {
    $beOk = $false
    $feOk = $false
    try {
        $r1 = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/v1/health/ready" -UseBasicParsing -TimeoutSec 2
        if ($r1.StatusCode -eq 200) { $beOk = $true }
    } catch {}
    try {
        $r2 = Invoke-WebRequest -Uri "http://127.0.0.1:3000" -UseBasicParsing -TimeoutSec 2
        if ($r2.StatusCode -eq 200) { $feOk = $true }
    } catch {}
    if ($beOk -and $feOk) { break }
    Start-Sleep -Seconds 1
}

& (Join-Path $PSScriptRoot "health_check.ps1")
