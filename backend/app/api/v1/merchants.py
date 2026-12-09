from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_tenant_context, require_merchant_role
from app.core.database import get_db
from app.models import AuditLog, Merchant
from app.schemas.merchant import AuditLogResponse, MerchantResponse, MerchantUpdateRequest
from app.services.audit_service import write_audit_log

router = APIRouter(prefix="/merchants", tags=["Merchants"])


@router.get("/current", response_model=MerchantResponse)
def get_current_merchant(
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    merchant = db.get(Merchant, ctx.merchant_id)
    return MerchantResponse.model_validate(merchant, from_attributes=True)


@router.patch("/current", response_model=MerchantResponse)
def update_current_merchant(
    req: MerchantUpdateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    merchant = db.get(Merchant, ctx.merchant_id)
    data = req.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(merchant, k, v)
    write_audit_log(
        db,
        action="MERCHANT_UPDATED",
        entity_type="merchant",
        entity_id=str(merchant.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"updated_fields": sorted(data.keys())},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(merchant)
    return MerchantResponse.model_validate(merchant, from_attributes=True)


@router.get("/current/audit-logs", response_model=List[AuditLogResponse])
def list_merchant_audit_logs(
    limit: int = Query(50, ge=1, le=200),
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(AuditLog)
        .filter(AuditLog.merchant_id == ctx.merchant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [AuditLogResponse.model_validate(r, from_attributes=True) for r in rows]
