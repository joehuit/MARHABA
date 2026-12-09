from decimal import Decimal
import re
from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, File, Form, Header, Query, Response, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, get_owned_store_or_404, get_tenant_context, require_merchant_role
from app.core.database import apply_rls_context, get_db
from app.core.exceptions import AppError
from app.models import InventorySnapshot, Product, ProductCategory, ProductImage, Store
from app.schemas.catalog import (
    CategoryCreateRequest,
    CategoryResponse,
    CategoryUpdateRequest,
    InventoryPolicyUpdateRequest,
    InventorySummary,
    ProductCreateRequest,
    ProductImageResponse,
    ProductResponse,
    ProductUpdateRequest,
)
from app.services.audit_service import write_audit_log
from app.services.storage_service import get_storage
from app.services.store_service import resolve_public_store_by_slug_or_host

router = APIRouter(tags=["Catalog, Inventory & Media"])


def _slugify(value: str) -> str:
    s = value.strip().lower()
    s = s.replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:160] or uuid.uuid4().hex[:8]


def _serialize_image(img: ProductImage) -> ProductImageResponse:
    return ProductImageResponse(
        id=img.id,
        storage_key=img.storage_key,
        url=f"/api/v1/media/{img.storage_key}",
        content_type=img.content_type,
        file_size_bytes=img.file_size_bytes,
        alt_text=img.alt_text,
        source=img.source,
        sort_order=img.sort_order,
        is_primary=img.is_primary,
    )


def _serialize_inventory(inv: Optional[InventorySnapshot]) -> Optional[InventorySummary]:
    if inv is None:
        return None
    return InventorySummary(
        physical_stock=f"{inv.physical_stock:.3f}",
        reserved_online_stock=f"{inv.reserved_online_stock:.3f}",
        safety_stock=f"{inv.safety_stock:.3f}",
        max_online_allocation=f"{inv.max_online_allocation:.3f}" if inv.max_online_allocation is not None else None,
        available_online_stock=f"{inv.available_online_stock:.3f}",
        last_pos_sync_at=inv.last_pos_sync_at,
    )


def _serialize_product(db: Session, p: Product) -> ProductResponse:
    inv = db.query(InventorySnapshot).filter(InventorySnapshot.product_id == p.id).first()
    imgs = (
        db.query(ProductImage)
        .filter(ProductImage.product_id == p.id)
        .order_by(ProductImage.is_primary.desc(), ProductImage.sort_order.asc())
        .all()
    )
    return ProductResponse(
        id=p.id,
        merchant_id=p.merchant_id,
        store_id=p.store_id,
        category_id=p.category_id,
        sku=p.sku,
        barcode=p.barcode,
        pos_name=p.pos_name,
        online_title=p.online_title,
        slug=p.slug,
        online_description=p.online_description,
        unit=p.unit,
        track_stock=p.track_stock,
        is_active_pos=p.is_active_pos,
        is_published_online=p.is_published_online,
        price_amount=f"{p.price_amount:.2f}",
        promo_price_amount=f"{p.promo_price_amount:.2f}" if p.promo_price_amount is not None else None,
        currency_code=p.currency_code,
        tax_rate=f"{p.tax_rate:.2f}",
        tax_class=p.tax_class,
        seo_title=p.seo_title,
        seo_description=p.seo_description,
        version=p.version,
        inventory=_serialize_inventory(inv),
        images=[_serialize_image(i) for i in imgs],
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


# --- Categories ---

@router.get("/stores/{store_id}/categories", response_model=List[CategoryResponse])
def list_categories(
    store_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    rows = (
        db.query(ProductCategory)
        .filter(ProductCategory.store_id == store.id, ProductCategory.merchant_id == ctx.merchant_id)
        .order_by(ProductCategory.sort_order.asc(), ProductCategory.name.asc())
        .all()
    )
    return [CategoryResponse.model_validate(r, from_attributes=True) for r in rows]


@router.post("/stores/{store_id}/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    store_id: uuid.UUID,
    req: CategoryCreateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    slug = _slugify(req.slug or req.name)
    exists = (
        db.query(ProductCategory)
        .filter(ProductCategory.store_id == store.id, ProductCategory.slug == slug)
        .first()
    )
    if exists:
        raise AppError("CATEGORY_SLUG_EXISTS", f"Category slug '{slug}' already exists in this store.", status_code=409)

    cat = ProductCategory(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        parent_id=req.parent_id,
        name=req.name.strip(),
        slug=slug,
        description=req.description,
        sort_order=req.sort_order,
        is_active=req.is_active,
    )
    db.add(cat)
    db.flush()
    write_audit_log(
        db,
        action="CATEGORY_CREATED",
        entity_type="category",
        entity_id=str(cat.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"store_id": str(store.id), "slug": slug},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat, from_attributes=True)


@router.patch("/stores/{store_id}/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    store_id: uuid.UUID,
    category_id: uuid.UUID,
    req: CategoryUpdateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    cat = (
        db.query(ProductCategory)
        .filter(
            ProductCategory.id == category_id,
            ProductCategory.store_id == store.id,
            ProductCategory.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if cat is None:
        raise AppError("CATEGORY_NOT_FOUND", "Category not found.", status_code=404)
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat, from_attributes=True)


@router.delete("/stores/{store_id}/categories/{category_id}", status_code=204)
def delete_category(
    store_id: uuid.UUID,
    category_id: uuid.UUID,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    cat = (
        db.query(ProductCategory)
        .filter(
            ProductCategory.id == category_id,
            ProductCategory.store_id == store.id,
            ProductCategory.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if cat is None:
        raise AppError("CATEGORY_NOT_FOUND", "Category not found.", status_code=404)
    db.delete(cat)
    db.commit()
    return None


# --- Products ---

@router.get("/stores/{store_id}/products", response_model=List[ProductResponse])
def list_products(
    store_id: uuid.UUID,
    q: Optional[str] = Query(None),
    category_id: Optional[uuid.UUID] = Query(None),
    published_only: bool = Query(False),
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    query = db.query(Product).filter(Product.store_id == store.id, Product.merchant_id == ctx.merchant_id)
    if category_id:
        query = query.filter(Product.category_id == category_id)
    if published_only:
        query = query.filter(Product.is_published_online.is_(True), Product.is_active_pos.is_(True))
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (Product.online_title.ilike(like)) | (Product.sku.ilike(like)) | (Product.barcode.ilike(like))
        )
    rows = query.order_by(Product.created_at.desc()).all()
    return [_serialize_product(db, p) for p in rows]


@router.post("/stores/{store_id}/products", response_model=ProductResponse, status_code=201)
def create_product(
    store_id: uuid.UUID,
    req: ProductCreateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    sku_clean = req.sku.strip().upper()
    if db.query(Product).filter(Product.store_id == store.id, Product.sku == sku_clean).first():
        raise AppError("DUPLICATE_SKU", f"SKU '{sku_clean}' already exists in this store.", status_code=409)

    title = (req.online_title or req.pos_name).strip()
    slug = _slugify(req.slug or title)
    if db.query(Product).filter(Product.store_id == store.id, Product.slug == slug).first():
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"

    if req.category_id:
        cat = (
            db.query(ProductCategory)
            .filter(ProductCategory.id == req.category_id, ProductCategory.store_id == store.id)
            .first()
        )
        if cat is None:
            raise AppError("CATEGORY_NOT_FOUND", "Specified category does not belong to this store.", status_code=404)

    prod = Product(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        category_id=req.category_id,
        sku=sku_clean,
        barcode=req.barcode.strip() if req.barcode else None,
        pos_name=req.pos_name.strip(),
        online_title=title,
        slug=slug,
        online_description=req.online_description,
        unit=req.unit,
        track_stock=req.track_stock,
        is_active_pos=True,
        is_published_online=req.is_published_online,
        price_amount=req.price_amount.quantize(Decimal("0.01")),
        promo_price_amount=req.promo_price_amount.quantize(Decimal("0.01")) if req.promo_price_amount is not None else None,
        currency_code="EUR",
        tax_rate=req.tax_rate,
        tax_class=req.tax_class,
        seo_title=req.seo_title,
        seo_description=req.seo_description,
    )
    db.add(prod)
    db.flush()

    inv = InventorySnapshot(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        product_id=prod.id,
        physical_stock=req.initial_stock,
        reserved_online_stock=Decimal("0.000"),
        safety_stock=req.safety_stock,
        max_online_allocation=req.max_online_allocation,
    )
    db.add(inv)
    write_audit_log(
        db,
        action="PRODUCT_CREATED",
        entity_type="product",
        entity_id=str(prod.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"sku": sku_clean, "price_eur": str(prod.price_amount), "tax_rate": str(prod.tax_rate)},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(prod)
    return _serialize_product(db, prod)


@router.get("/stores/{store_id}/products/{product_id}", response_model=ProductResponse)
def get_product(
    store_id: uuid.UUID,
    product_id: uuid.UUID,
    ctx: AuthContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    prod = (
        db.query(Product)
        .filter(Product.id == product_id, Product.store_id == store.id, Product.merchant_id == ctx.merchant_id)
        .first()
    )
    if prod is None:
        raise AppError("PRODUCT_NOT_FOUND", "Product not found.", status_code=404)
    return _serialize_product(db, prod)


@router.patch("/stores/{store_id}/products/{product_id}", response_model=ProductResponse)
def update_product(
    store_id: uuid.UUID,
    product_id: uuid.UUID,
    req: ProductUpdateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    prod = (
        db.query(Product)
        .filter(Product.id == product_id, Product.store_id == store.id, Product.merchant_id == ctx.merchant_id)
        .first()
    )
    if prod is None:
        raise AppError("PRODUCT_NOT_FOUND", "Product not found.", status_code=404)

    data = req.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k in ("price_amount", "promo_price_amount") and v is not None:
            v = v.quantize(Decimal("0.01"))
        setattr(prod, k, v)
    prod.version += 1
    write_audit_log(
        db,
        action="PRODUCT_UPDATED",
        entity_type="product",
        entity_id=str(prod.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"updated_fields": sorted(data.keys())},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    db.refresh(prod)
    return _serialize_product(db, prod)


@router.delete("/stores/{store_id}/products/{product_id}", status_code=204)
def archive_product(
    store_id: uuid.UUID,
    product_id: uuid.UUID,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    prod = (
        db.query(Product)
        .filter(Product.id == product_id, Product.store_id == store.id, Product.merchant_id == ctx.merchant_id)
        .first()
    )
    if prod is None:
        raise AppError("PRODUCT_NOT_FOUND", "Product not found.", status_code=404)
    prod.is_active_pos = False
    prod.is_published_online = False
    prod.version += 1
    write_audit_log(
        db,
        action="PRODUCT_ARCHIVED",
        entity_type="product",
        entity_id=str(prod.id),
        merchant_id=ctx.merchant_id,
        actor_user_id=ctx.user.id,
        details={"sku": prod.sku},
        ip_address=ctx.ip_address,
        request_id=ctx.request_id,
    )
    db.commit()
    return None


# --- Inventory Policy ---

@router.patch("/stores/{store_id}/inventory/{product_id}/policy", response_model=InventorySummary)
def update_inventory_policy(
    store_id: uuid.UUID,
    product_id: uuid.UUID,
    req: InventoryPolicyUpdateRequest,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    inv = (
        db.query(InventorySnapshot)
        .filter(
            InventorySnapshot.product_id == product_id,
            InventorySnapshot.store_id == store.id,
            InventorySnapshot.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if inv is None:
        raise AppError("INVENTORY_NOT_FOUND", "Inventory record not found.", status_code=404)
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(inv, k, v)
    inv.version += 1
    db.commit()
    db.refresh(inv)
    return _serialize_inventory(inv)


# --- Media Uploads & Access Control ---

@router.post("/stores/{store_id}/products/{product_id}/images", response_model=ProductImageResponse, status_code=201)
async def upload_product_image(
    store_id: uuid.UUID,
    product_id: uuid.UUID,
    file: UploadFile = File(...),
    alt_text: Optional[str] = Form(None),
    is_primary: bool = Form(False),
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    prod = (
        db.query(Product)
        .filter(Product.id == product_id, Product.store_id == store.id, Product.merchant_id == ctx.merchant_id)
        .first()
    )
    if prod is None:
        raise AppError("PRODUCT_NOT_FOUND", "Product not found.", status_code=404)

    raw = await file.read()
    storage = get_storage()
    key, size, ct = storage.save_sanitized_image(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        folder="products",
        raw_bytes=raw,
        content_type=file.content_type or "",
    )
    existing_count = db.query(ProductImage).filter(ProductImage.product_id == prod.id).count()
    make_primary = is_primary or existing_count == 0
    if make_primary:
        db.query(ProductImage).filter(ProductImage.product_id == prod.id).update({"is_primary": False})

    img = ProductImage(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        product_id=prod.id,
        storage_key=key,
        content_type=ct,
        file_size_bytes=size,
        alt_text=alt_text,
        source="DASHBOARD",
        sort_order=existing_count,
        is_primary=make_primary,
    )
    db.add(img)
    db.commit()
    db.refresh(img)
    return _serialize_image(img)


@router.delete("/stores/{store_id}/products/{product_id}/images/{image_id}", status_code=204)
def delete_product_image(
    store_id: uuid.UUID,
    product_id: uuid.UUID,
    image_id: uuid.UUID,
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    img = (
        db.query(ProductImage)
        .filter(
            ProductImage.id == image_id,
            ProductImage.product_id == product_id,
            ProductImage.store_id == store.id,
            ProductImage.merchant_id == ctx.merchant_id,
        )
        .first()
    )
    if img is None:
        raise AppError("IMAGE_NOT_FOUND", "Product image not found.", status_code=404)
    key = img.storage_key
    db.delete(img)
    db.commit()
    get_storage().delete(key)
    return None


@router.post("/stores/{store_id}/logo")
async def upload_store_logo(
    store_id: uuid.UUID,
    file: UploadFile = File(...),
    ctx: AuthContext = Depends(require_merchant_role("owner", "admin")),
    db: Session = Depends(get_db),
):
    store = get_owned_store_or_404(db, store_id, ctx.merchant_id)
    raw = await file.read()
    storage = get_storage()
    key, size, ct = storage.save_sanitized_image(
        merchant_id=ctx.merchant_id,
        store_id=store.id,
        folder="branding",
        raw_bytes=raw,
        content_type=file.content_type or "",
    )
    old_key = store.logo_storage_key
    store.logo_storage_key = key
    db.commit()
    if old_key:
        storage.delete(old_key)
    return {"logo_storage_key": key, "url": f"/api/v1/media/{key}", "size": size, "content_type": ct}


@router.get("/media/{storage_key:path}")
def serve_media(storage_key: str, db: Session = Depends(get_db)):
    """
    Serves only registered tenant media belonging to active public stores/products.
    Blocks path traversal and unreferenced/orphaned keys.
    """
    apply_rls_context(db, is_platform_admin=True)
    img = db.query(ProductImage).filter(ProductImage.storage_key == storage_key).first()
    if img is not None:
        store = db.get(Store, img.store_id)
        if store is None or store.status != "ACTIVE":
            raise AppError("MEDIA_NOT_FOUND", "Media not available.", status_code=404)
        content = get_storage().read_bytes(storage_key)
        return Response(content=content, media_type=img.content_type)

    store_logo = db.query(Store).filter(Store.logo_storage_key == storage_key, Store.status == "ACTIVE").first()
    if store_logo is not None:
        content = get_storage().read_bytes(storage_key)
        ct = "image/png" if storage_key.endswith(".png") else ("image/webp" if storage_key.endswith(".webp") else "image/jpeg")
        return Response(content=content, media_type=ct)

    raise AppError("MEDIA_NOT_FOUND", "Media file not found.", status_code=404)


# --- Public Multi-Tenant Storefront Read APIs ---

@router.get("/storefront/categories", response_model=List[CategoryResponse])
def storefront_categories(
    slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    rows = (
        db.query(ProductCategory)
        .filter(ProductCategory.store_id == store.id, ProductCategory.is_active.is_(True))
        .order_by(ProductCategory.sort_order.asc(), ProductCategory.name.asc())
        .all()
    )
    return [CategoryResponse.model_validate(r, from_attributes=True) for r in rows]


@router.get("/storefront/products", response_model=List[ProductResponse])
def storefront_products(
    slug: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    category_slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    query = db.query(Product).filter(
        Product.store_id == store.id,
        Product.is_published_online.is_(True),
        Product.is_active_pos.is_(True),
    )
    if category_slug:
        cat = (
            db.query(ProductCategory)
            .filter(ProductCategory.store_id == store.id, ProductCategory.slug == category_slug)
            .first()
        )
        if cat:
            query = query.filter(Product.category_id == cat.id)
        else:
            return []
    if q:
        like = f"%{q.strip()}%"
        query = query.filter((Product.online_title.ilike(like)) | (Product.online_description.ilike(like)))
    rows = query.order_by(Product.created_at.desc()).all()
    return [_serialize_product(db, p) for p in rows]


@router.get("/storefront/products/{product_slug}", response_model=ProductResponse)
def storefront_product_detail(
    product_slug: str,
    slug: Optional[str] = Query(None),
    x_store_host: Optional[str] = Header(None, alias="X-Store-Host"),
    host: Optional[str] = Header(None),
    db: Session = Depends(get_db),
):
    store = resolve_public_store_by_slug_or_host(db, slug=slug, host_header=x_store_host or host)
    prod = (
        db.query(Product)
        .filter(
            Product.store_id == store.id,
            Product.slug == product_slug,
            Product.is_published_online.is_(True),
            Product.is_active_pos.is_(True),
        )
        .first()
    )
    if prod is None:
        raise AppError("PRODUCT_NOT_FOUND", "Product not found in this storefront.", status_code=404)
    return _serialize_product(db, prod)
