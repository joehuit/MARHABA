from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, Header, Query
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_owned_store_or_404, get_tenant_context, require_merchant_role
from app.core.database import get_db
from app.models import Store
from app.schemas.merchant import StoreCreateRequest, StoreResponse, StoreUpdateRequest
from app.services.store_service import (
    provision_store,
    resolve_public_store_by_slug_or_host,
    to_store_response,
    update_store,
)

router = APIRouter(tags=["Stores & Subdomain Resolution"])


@router.post("/stores", response_model=StoreResponse, status_code=201)
def create_store_endpoint(
    req: StoreCreateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = provision_store(
        db=db,
        merchant_id=ctx.merchant_id,
        slug=req.slug,
        display_name=req.display_name,
        actor_user_id=ctx.user.id,
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
        tagline=req.tagline,
        pricing_mode=req.pricing_mode,
        tax_mode=req.tax_mode,
        primary_color=req.primary_color,
        accent_color=req.accent_color,
        contact_email=str(req.contact_email) if req.contact_email else None,
        contact_phone=req.contact_phone,
        contact_address=req.contact_address,
        is_public=req.is_public,
    )
    db.commit()
    db.refresh(store)
    return to_store_response(store)


@router.get("/stores", response_model=List[StoreResponse])
def list_merchant_stores(
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    stores = (
        db.query(Store)
        .filter(Store.merchant_id == ctx.merchant_id, Store.status != "DELETED")
        .order_by(Store.created_at.asc())
        .all()
    )
    return [to_store_response(s) for s in stores]


@router.get("/stores/{store_id}", response_model=StoreResponse)
def get_store_endpoint(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    return to_store_response(store)


@router.patch("/stores/{store_id}", response_model=StoreResponse)
def update_store_endpoint(
    store_id: uuid.UUID,
    req: StoreUpdateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    updated = update_store(
        db=db,
        store=store,
        req=req,
        actor_user_id=ctx.user.id,
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    return to_store_response(updated)


@router.get("/storefront/resolve", response_model=StoreResponse)
def resolve_storefront_endpoint(
    slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    return to_store_response(store)
