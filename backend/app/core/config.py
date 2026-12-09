from functools import lru_cache
from typing import List, Literal, Set
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


RESERVED_STORE_SLUGS: Set[str] = {
    "www", "api", "app", "admin", "auth", "cdn", "static", "media", "assets",
    "mail", "smtp", "imap", "status", "support", "help", "docs", "marhaba",
    "billing", "pos", "cloud", "store", "shop", "dashboard", "portal", "root",
    "system", "health", "metrics", "dev", "staging", "prod", "test", "demo",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Environment separation
    app_env: Literal["development", "staging", "production", "test"] = "development"
    app_name: str = "MARHABA CLOUD"
    app_version: str = "0.1.0-phase1"
    debug: bool = False

    # Database
    database_url: str = Field(
        default="postgresql+psycopg://marhaba_app:marhaba_dev@127.0.0.1:5432/marhaba_cloud_dev"
    )
    db_echo: bool = False
    db_pool_size: int = 10
    db_max_overflow: int = 20

    # Security / JWT
    jwt_secret_key: str = Field(default="dev-only-change-before-staging-or-production-32bytes")
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 15
    jwt_refresh_token_expire_days: int = 14
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"

    # Wave 1 Germany-only commercial & localization configuration (OQ-02 / OQ-05 / OQ-07 / OQ-08)
    wave1_country_code: str = "DE"
    wave1_currency_code: str = "EUR"
    wave1_enabled_currencies: List[str] = Field(default_factory=lambda: ["EUR"])
    wave1_default_locale: str = "de-DE"
    wave1_default_language: str = "de"
    wave1_supported_web_languages: List[str] = Field(default_factory=lambda: ["de", "en", "fr", "ar"])
    wave1_timezone: str = "Europe/Berlin"
    wave1_default_vat_rates: List[str] = Field(default_factory=lambda: ["19.00", "7.00", "0.00"])
    platform_base_domain: str = "marhaba.com"
    max_primary_pos_devices_per_store: int = 1
    slug_tombstone_days: int = 90

    # Storage abstraction
    storage_backend: Literal["local", "s3"] = "local"
    local_storage_root: str = "./storage_data"
    s3_bucket_name: str = ""
    s3_endpoint_url: str = ""
    s3_region: str = "eu-central-1"
    s3_access_key_id: str = ""
    s3_secret_access_key: str = ""
    max_image_upload_bytes: int = 5 * 1024 * 1024  # 5 MB

    # CORS
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    cors_origin_regex: str = ""

    @field_validator("database_url")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        url = value.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://"):]
        return url

    @field_validator("wave1_currency_code")
    @classmethod
    def enforce_wave1_eur_only(cls, value: str) -> str:
        clean = value.strip().upper()
        if clean != "EUR":
            raise ValueError("Wave 1 only permits EUR currency (OQ-02).")
        return clean

    @field_validator("wave1_country_code")
    @classmethod
    def enforce_wave1_germany_only(cls, value: str) -> str:
        clean = value.strip().upper()
        if clean != "DE":
            raise ValueError("Wave 1 only permits Germany (DE) launch scope (OQ-02).")
        return clean

    @field_validator("jwt_secret_key")
    @classmethod
    def validate_secret_length(cls, value: str) -> str:
        if len(value) < 32:
            raise ValueError("JWT_SECRET_KEY must be at least 32 characters long.")
        return value

    @property
    def cors_origin_list(self) -> List[str]:
        origins: List[str] = []
        for raw in self.cors_origins.split(","):
            item = raw.strip().rstrip("/")
            if not item:
                continue
            if not item.startswith("http://") and not item.startswith("https://"):
                item = f"https://{item}"
            origins.append(item)
        return origins

    @property
    def is_postgres(self) -> bool:
        return self.database_url.startswith("postgresql")


@lru_cache
def get_settings() -> Settings:
    return Settings()
