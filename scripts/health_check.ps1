$ErrorActionPreference = "SilentlyContinue"
Write-Host "Checking MARHABA PLATFORM local endpoints..." -ForegroundColor Cyan

try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 4
    Write-Host "  [OK] Backend Liveness:  $($health.status) ($($health.wave1.country)/$($health.wave1.currency))" -ForegroundColor Green
} catch {
    Write-Host "  [WAIT] Backend not yet responding on http://127.0.0.1:8000" -ForegroundColor Yellow
}

try {
    $ready = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health/ready" -TimeoutSec 4
    Write-Host "  [OK] Backend Readiness: $($ready.status) (DB: $($ready.database))" -ForegroundColor Green
} catch {
    Write-Host "  [WARN] Backend DB readiness check failed." -ForegroundColor Yellow
}

try {
    $fe = Invoke-WebRequest -Uri "http://127.0.0.1:3000" -UseBasicParsing -TimeoutSec 4
    Write-Host "  [OK] Frontend HTTP:     $($fe.StatusCode)" -ForegroundColor Green
} catch {
    Write-Host "  [WAIT] Frontend still warming up on http://localhost:3000" -ForegroundColor Yellow
}
