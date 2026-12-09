from typing import Generator, Optional
import uuid
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


def build_engine(database_url: Optional[str] = None):
    settings = get_settings()
    url = database_url or settings.database_url
    kwargs = {"echo": settings.db_echo, "future": True}
    if url.startswith("postgresql"):
        kwargs.update(
            {
                "pool_pre_ping": True,
                "pool_size": settings.db_pool_size,
                "max_overflow": settings.db_max_overflow,
            }
        )
    else:
        kwargs.update({"connect_args": {"check_same_thread": False}})
    return create_engine(url, **kwargs)


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def apply_rls_context(
    db: Session,
    merchant_id: Optional[uuid.UUID] = None,
    is_platform_admin: bool = False,
) -> None:
    """
    Sets PostgreSQL transaction-local RLS context variables:
      - app.current_merchant_id
      - app.is_platform_admin
    Safe no-op on non-PostgreSQL engines (e.g. offline SQLite unit tests).
    """
    bind = db.get_bind()
    if bind is None or bind.dialect.name != "postgresql":
        return

    merchant_val = str(merchant_id) if merchant_id is not None else ""
    admin_val = "true" if is_platform_admin else "false"
    db.execute(text("SELECT set_config('app.current_merchant_id', :mid, true);"), {"mid": merchant_val})
    db.execute(text("SELECT set_config('app.is_platform_admin', :adm, true);"), {"adm": admin_val})


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
