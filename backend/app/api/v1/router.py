from fastapi import APIRouter
from app.api.v1 import auth, catalog, health, merchants, stores

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(merchants.router)
api_v1_router.include_router(stores.router)
api_v1_router.include_router(catalog.router)
