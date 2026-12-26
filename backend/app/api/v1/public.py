from typing import Optional
import uuid
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.core.database import apply_rls_context, get_db
from app.models.audit import AuditLog

router = APIRouter(prefix="/public", tags=["public"])


class PublicInquiryCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=60)
    business_name: Optional[str] = Field(default=None, max_length=160)
    interest_type: str = Field(default="demo", max_length=64)
    package_name: Optional[str] = Field(default=None, max_length=120)
    message: str = Field(min_length=5, max_length=2500)
    locale: str = Field(default="de", max_length=10)


class PublicInquiryResponse(BaseModel):
    id: str
    status: str
    reference_code: str


@router.post("/inquiries", response_model=PublicInquiryResponse, status_code=status.HTTP_201_CREATED)
def submit_public_inquiry(payload: PublicInquiryCreate, db: Session = Depends(get_db)):
    """
    Persists public commercial inquiries (Request a Demo, POS Hardware Quote,
    Online Store setup, Contact Sales) durably in PostgreSQL audit_logs so
    platform administrators can review every real submission in MARHABA ADMIN.
    """
    apply_rls_context(db, is_platform_admin=True)
    ref = f"INQ-{uuid.uuid4().hex[:8].upper()}"
    entry = AuditLog(
        merchant_id=None,
        actor_type="public_visitor",
        actor_id=None,
        action=f"public.inquiry.{payload.interest_type}",
        entity_type="sales_inquiry",
        entity_id=ref,
        metadata_json={
            "reference_code": ref,
            "full_name": payload.full_name.strip(),
            "email": str(payload.email).strip().lower(),
            "phone": (payload.phone or "").strip() or None,
            "business_name": (payload.business_name or "").strip() or None,
            "interest_type": payload.interest_type,
            "package_name": payload.package_name,
            "message": payload.message.strip(),
            "locale": payload.locale,
        },
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return PublicInquiryResponse(id=str(entry.id), status="received", reference_code=ref)
