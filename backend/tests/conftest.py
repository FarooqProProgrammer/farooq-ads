import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["AI_MOCK_MODE"] = "true"

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings

get_settings.cache_clear()

from app.core.database import Base, SessionLocal, engine
from app.main import create_app


@pytest.fixture()
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    del db_session
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client
