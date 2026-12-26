from fastapi import APIRouter
from app.api.v1 import admin, auth, catalog, commerce, health, merchants, public, stores

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(health.router)
api_v1_router.include_router(public.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(merchants.router)
api_v1_router.include_router(stores.router)
api_v1_router.include_router(catalog.router)
api_v1_router.include_router(commerce.router)
api_v1_router.include_router(admin.router)
