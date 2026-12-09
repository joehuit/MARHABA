import asyncio
import os
from pathlib import Path
import selectors
import threading
from typing import Any, Generator
from alembic import command
from alembic.config import Config
import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.database import get_db
from app.main import create_app


BACKEND_DIR = Path(__file__).resolve().parent.parent


class _EventSelector(selectors.BaseSelector):
    """Zero-socket selector backed by threading.Event for sandboxed in-process ASGI tests."""

    def __init__(self) -> None:
        self._wakeup = threading.Event()
        self._map: dict[Any, selectors.SelectorKey] = {}

    def wakeup(self) -> None:
        self._wakeup.set()

    def register(self, fileobj, events, data=None):
        key = selectors.SelectorKey(fileobj, id(fileobj), events, data)
        self._map[fileobj] = key
        return key

    def unregister(self, fileobj):
        return self._map.pop(fileobj)

    def select(self, timeout=None):
        self._wakeup.wait(timeout=timeout)
        self._wakeup.clear()
        return []

    def get_map(self):
        return self._map

    def close(self):
        self._map.clear()


class _SocketlessEventLoop(asyncio.SelectorEventLoop):
    """SelectorEventLoop without socket.socketpair(), safe in network-isolated sandboxes."""

    def __init__(self) -> None:
        self._event_selector = _EventSelector()
        super().__init__(selector=self._event_selector)

    def _make_self_pipe(self) -> None:
        self._ssock = None
        self._csock = None

    def _close_self_pipe(self) -> None:
        pass

    def _write_to_self(self) -> None:
        self._event_selector.wakeup()


class ASGITestClient:
    """In-process ASGI HTTP client using httpx.ASGITransport with zero loopback sockets."""

    def __init__(self, app):
        self.app = app
        self.base_url = "http://testserver"

    def request(self, method: str, url: str, **kwargs: Any) -> httpx.Response:
        async def _send() -> httpx.Response:
            transport = httpx.ASGITransport(app=self.app)
            async with httpx.AsyncClient(transport=transport, base_url=self.base_url) as ac:
                return await ac.request(method, url, **kwargs)

        loop = _SocketlessEventLoop()
        try:
            asyncio.set_event_loop(loop)
            return loop.run_until_complete(_send())
        finally:
            try:
                loop.run_until_complete(loop.shutdown_asyncgens())
            except Exception:
                pass
            asyncio.set_event_loop(None)
            loop.close()

    def get(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("GET", url, **kwargs)

    def post(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("POST", url, **kwargs)

    def patch(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("PATCH", url, **kwargs)

    def put(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("PUT", url, **kwargs)

    def delete(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("DELETE", url, **kwargs)


@pytest.fixture(scope="session")
def test_db_url(tmp_path_factory) -> str:
    env_url = os.environ.get("TEST_DATABASE_URL")
    if env_url:
        return env_url
    db_file = tmp_path_factory.mktemp("db") / "marhaba_test.db"
    return f"sqlite:///{db_file.as_posix()}"


@pytest.fixture(scope="session")
def migrated_engine(test_db_url: str):
    os.environ["DATABASE_URL"] = test_db_url
    os.environ["APP_ENV"] = "test"
    get_settings.cache_clear()

    alembic_cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    command.upgrade(alembic_cfg, "head")

    kwargs: dict[str, Any] = {"future": True}
    if test_db_url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    eng = create_engine(test_db_url, **kwargs)
    yield eng
    eng.dispose()


@pytest.fixture()
def db_session(migrated_engine) -> Generator[Session, None, None]:
    TestingSessionLocal = sessionmaker(bind=migrated_engine, autoflush=False, autocommit=False, expire_on_commit=False)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[ASGITestClient, None, None]:
    app = create_app()

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield ASGITestClient(app)
    app.dependency_overrides.clear()
