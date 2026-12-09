from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(prefix="/health", tags=["Health & Operations"])


@router.get("")
def liveness_check():
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "wave1": {
            "country": settings.wave1_country_code,
            "currency": settings.wave1_currency_code,
            "default_locale": settings.wave1_default_locale,
            "timezone": settings.wave1_timezone,
            "base_domain": settings.platform_base_domain,
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/ready")
def readiness_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "ready",
        "database": "connected",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
