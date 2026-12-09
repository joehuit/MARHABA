from typing import Generator, Optional
import uuid
from sqlalchemy import create_engine, event, text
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


def _exec_rls_set_config(connection, merchant_id: Optional[uuid.UUID], is_platform_admin: bool) -> None:
    if connection.dialect.name != "postgresql":
        return
    merchant_val = str(merchant_id) if merchant_id is not None else ""
    admin_val = "true" if is_platform_admin else "false"
    connection.execute(text("SELECT set_config('app.current_merchant_id', :mid, true);"), {"mid": merchant_val})
    connection.execute(text("SELECT set_config('app.is_platform_admin', :adm, true);"), {"adm": admin_val})


@event.listens_for(Session, "after_begin")
def _reapply_rls_on_new_transaction(session: Session, transaction, connection) -> None:
    """
    Re-applies transaction-local PostgreSQL RLS settings whenever a request-scoped
    Session begins a new transaction (e.g. for db.refresh() or serialization after db.commit()).
    """
    ctx = session.info.get("rls_context")
    if ctx is not None:
        _exec_rls_set_config(connection, ctx["merchant_id"], ctx["is_platform_admin"])


def apply_rls_context(
    db: Session,
    merchant_id: Optional[uuid.UUID] = None,
    is_platform_admin: bool = False,
) -> None:
    """
    Sets PostgreSQL transaction-local RLS context variables:
      - app.current_merchant_id
      - app.is_platform_admin
    Persists on the request-scoped Session.info so post-commit reads/refreshes keep the same verified tenant context.
    Safe no-op on non-PostgreSQL engines.
    """
    db.info["rls_context"] = {
        "merchant_id": merchant_id,
        "is_platform_admin": is_platform_admin,
    }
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
