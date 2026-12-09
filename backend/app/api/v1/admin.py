from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional
import uuid
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, require_platform_admin
from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import AppError
from app.models import AuditLog, Merchant, Order, Product, SlugTombstone, Store, SubscriptionPlan, User
from app.services.audit_service import write_audit_log

router = APIRouter(prefix="/admin", tags=["MARHABA ADMIN (Platform Owner)"])


class AdminReasonRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)


class PlanCreateRequest(BaseModel):
    code: str = Field(..., min_length=2, max_length=48)
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = None
    monthly_price_eur: Decimal = Field(..., ge=Decimal("0.00"))
    max_products: int = Field(500, ge=1)
    max_monthly_orders: int = Field(1000, ge=1)
    max_pos_devices: int = Field(1, ge=1)
    max_storage_mb: int = Field(1024, ge=64)


@router.get("/overview")
def admin_overview(
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    merchants_total = db.query(func.count(Merchant.id)).scalar() or 0
    merchants_active = db.query(func.count(Merchant.id)).filter(Merchant.status == "ACTIVE").scalar() or 0
    stores_total = db.query(func.count(Store.id)).scalar() or 0
    stores_public = db.query(func.count(Store.id)).filter(Store.status == "ACTIVE", Store.is_public.is_(True)).scalar() or 0
    users_total = db.query(func.count(User.id)).scalar() or 0
    products_total = db.query(func.count(Product.id)).scalar() or 0
    orders_total = db.query(func.count(Order.id)).scalar() or 0
    plans_total = db.query(func.count(SubscriptionPlan.id)).scalar() or 0

    return {
        "platform": settings.app_name,
        "version": settings.app_version,
        "wave1_scope": {
            "country": settings.wave1_country_code,
            "currency": settings.wave1_currency_code,
            "locale": settings.wave1_default_locale,
            "base_domain": settings.platform_base_domain,
        },
        "metrics": {
            "merchants_total": merchants_total,
            "merchants_active": merchants_active,
            "stores_total": stores_total,
            "stores_public": stores_public,
            "users_total": users_total,
            "products_total": products_total,
            "orders_total": orders_total,
            "plans_total": plans_total,
        },
    }


@router.get("/merchants")
def admin_list_merchants(
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(Merchant).order_by(Merchant.created_at.desc()).all()
    return [
        {
            "id": str(m.id),
            "legal_name": m.legal_name,
            "display_name": m.display_name,
            "country_code": m.country_code,
            "currency_code": m.currency_code,
            "tax_mode": m.tax_mode,
            "status": m.status,
            "created_at": m.created_at.isoformat(),
        }
        for m in rows
    ]


@router.post("/merchants/{merchant_id}/suspend")
def admin_suspend_merchant(
    merchant_id: uuid.UUID,
    req: AdminReasonRequest,
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    merchant = db.get(Merchant, merchant_id)
    if merchant is None:
        raise AppError("MERCHANT_NOT_FOUND", "Merchant not found.", status_code=404)
    merchant.status = "SUSPENDED"
    # Suspend online stores without affecting local offline POS
    db.query(Store).filter(Store.merchant_id == merchant_id).update({"status": "SUSPENDED", "is_public": False})
    write_audit_log(
        db,
        action="ADMIN_MERCHANT_SUSPENDED",
        entity_type="merchant",
        entity_id=str(merchant.id),
        merchant_id=merchant.id,
        actor_user_id=ctx.user.id,
        actor_type="PLATFORM_ADMIN",
        details={"reason": req.reason},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    return {"merchant_id": str(merchant.id), "status": merchant.status}


@router.post("/merchants/{merchant_id}/activate")
def admin_activate_merchant(
    merchant_id: uuid.UUID,
    req: AdminReasonRequest,
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    merchant = db.get(Merchant, merchant_id)
    if merchant is None:
        raise AppError("MERCHANT_NOT_FOUND", "Merchant not found.", status_code=404)
    merchant.status = "ACTIVE"
    db.query(Store).filter(Store.merchant_id == merchant_id, Store.status == "SUSPENDED").update({"status": "ACTIVE"})
    write_audit_log(
        db,
        action="ADMIN_MERCHANT_ACTIVATED",
        entity_type="merchant",
        entity_id=str(merchant.id),
        merchant_id=merchant.id,
        actor_user_id=ctx.user.id,
        actor_type="PLATFORM_ADMIN",
        details={"reason": req.reason},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    return {"merchant_id": str(merchant.id), "status": merchant.status}


@router.get("/stores")
def admin_list_stores(
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(Store).order_by(Store.created_at.desc()).all()
    return [
        {
            "id": str(s.id),
            "merchant_id": str(s.merchant_id),
            "slug": s.slug,
            "subdomain": s.subdomain,
            "display_name": s.display_name,
            "currency_code": s.currency_code,
            "status": s.status,
            "is_public": s.is_public,
            "created_at": s.created_at.isoformat(),
        }
        for s in rows
    ]


@router.post("/stores/{store_id}/suspend")
def admin_suspend_store(
    store_id: uuid.UUID,
    req: AdminReasonRequest,
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    store = db.get(Store, store_id)
    if store is None:
        raise AppError("STORE_NOT_FOUND", "Store not found.", status_code=404)
    store.status = "SUSPENDED"
    store.is_public = False
    # Add subdomain takeover protection tombstone
    if not db.query(SlugTombstone).filter(SlugTombstone.slug == store.slug).first():
        db.add(
            SlugTombstone(
                slug=store.slug,
                former_merchant_id=store.merchant_id,
                locked_until=datetime.now(timezone.utc) + timedelta(days=get_settings().slug_tombstone_days),
            )
        )
    write_audit_log(
        db,
        action="ADMIN_STORE_SUSPENDED",
        entity_type="store",
        entity_id=str(store.id),
        merchant_id=store.merchant_id,
        actor_user_id=ctx.user.id,
        actor_type="PLATFORM_ADMIN",
        details={"slug": store.slug, "reason": req.reason},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    return {"store_id": str(store.id), "status": store.status}


@router.post("/stores/{store_id}/activate")
def admin_activate_store(
    store_id: uuid.UUID,
    req: AdminReasonRequest,
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    store = db.get(Store, store_id)
    if store is None:
        raise AppError("STORE_NOT_FOUND", "Store not found.", status_code=404)
    store.status = "ACTIVE"
    store.is_public = True
    write_audit_log(
        db,
        action="ADMIN_STORE_ACTIVATED",
        entity_type="store",
        entity_id=str(store.id),
        merchant_id=store.merchant_id,
        actor_user_id=ctx.user.id,
        actor_type="PLATFORM_ADMIN",
        details={"slug": store.slug, "reason": req.reason},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    return {"store_id": str(store.id), "status": store.status}


@router.get("/users")
def admin_list_users(
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": str(u.id),
            "email": u.email,
            "full_name": u.full_name,
            "is_active": u.is_active,
            "is_platform_admin": u.is_platform_admin,
            "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
            "created_at": u.created_at.isoformat(),
        }
        for u in rows
    ]


@router.get("/plans")
def admin_list_plans(
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(SubscriptionPlan).order_by(SubscriptionPlan.monthly_price_eur.asc()).all()
    return [
        {
            "id": str(p.id),
            "code": p.code,
            "name": p.name,
            "description": p.description,
            "monthly_price_eur": f"{p.monthly_price_eur:.2f}",
            "max_products": p.max_products,
            "max_monthly_orders": p.max_monthly_orders,
            "max_pos_devices": p.max_pos_devices,
            "max_storage_mb": p.max_storage_mb,
            "is_active": p.is_active,
        }
        for p in rows
    ]


@router.post("/plans", status_code=201)
def admin_create_plan(
    req: PlanCreateRequest,
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    code = req.code.strip().upper()
    if db.query(SubscriptionPlan).filter(SubscriptionPlan.code == code).first():
        raise AppError("PLAN_CODE_EXISTS", f"Plan code '{code}' already exists.", status_code=409)
    plan = SubscriptionPlan(
        code=code,
        name=req.name.strip(),
        description=req.description,
        monthly_price_eur=req.monthly_price_eur.quantize(Decimal("0.01")),
        max_products=req.max_products,
        max_monthly_orders=req.max_monthly_orders,
        max_pos_devices=req.max_pos_devices,
        max_storage_mb=req.max_storage_mb,
    )
    db.add(plan)
    db.flush()
    write_audit_log(
        db,
        action="ADMIN_PLAN_CREATED",
        entity_type="subscription_plan",
        entity_id=str(plan.id),
        actor_user_id=ctx.user.id,
        actor_type="PLATFORM_ADMIN",
        details={"code": code, "monthly_price_eur": str(plan.monthly_price_eur)},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    return {"id": str(plan.id), "code": plan.code, "name": plan.name, "monthly_price_eur": f"{plan.monthly_price_eur:.2f}"}


@router.get("/audit-logs")
def admin_list_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": str(r.id),
            "merchant_id": str(r.merchant_id) if r.merchant_id else None,
            "actor_user_id": str(r.actor_user_id) if r.actor_user_id else None,
            "actor_type": r.actor_type,
            "action": r.action,
            "entity_type": r.entity_type,
            "entity_id": r.entity_id,
            "details": r.details,
            "ip_address": r.ip_address,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.get("/system/health")
def admin_system_health(
    ctx: AuthContext = Depends(require_platform_admin),
    db: Session = Depends(get_db),
):
    db.execute(text("SELECT 1"))
    dialect = db.get_bind().dialect.name
    return {
        "status": "healthy",
        "database_dialect": dialect,
        "rls_active_in_postgres": dialect == "postgresql",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
