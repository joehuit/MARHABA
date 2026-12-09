from datetime import datetime
from typing import Optional
import uuid
from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, UniqueConstraint, Uuid, text
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class Merchant(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "merchants"

    legal_name: Mapped[str] = mapped_column(String(255), nullable=False)
    display_name: Mapped[str] = mapped_column(String(255), nullable=False)
    country_code: Mapped[str] = mapped_column(String(2), nullable=False, default="DE")
    currency_code: Mapped[str] = mapped_column(String(3), nullable=False, default="EUR")
    default_locale: Mapped[str] = mapped_column(String(16), nullable=False, default="de-DE")
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="Europe/Berlin")
    vat_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)  # e.g. DE123456789
    tax_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="STANDARD")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="ACTIVE")


class MerchantMember(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "merchant_members"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="owner")  # owner | admin | staff
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    __table_args__ = (
        UniqueConstraint("merchant_id", "user_id", name="uq_merchant_members_merchant_user"),
    )


class SyncDevice(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Registered MARHABA POS desktop device (OQ-05).
    Wave 1 enforces 1 active primary POS device per store via unique partial index,
    while keeping unique device_id architecture extensible for future multi-device support.
    """
    __tablename__ = "sync_devices"

    merchant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    store_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True
    )
    device_name: Mapped[str] = mapped_column(String(120), nullable=False)
    pos_machine_id: Mapped[str] = mapped_column(String(64), nullable=False)  # WLP-XXXX-XXXX-XXXX-XXXX
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="ACTIVE")  # ACTIVE | REVOKED
    sync_epoch: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    pos_app_version: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    last_heartbeat_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_sync_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        Index(
            "uq_sync_devices_active_primary_per_store",
            "store_id",
            unique=True,
            postgresql_where=text("status = 'ACTIVE' AND is_primary = true"),
        ),
    )
