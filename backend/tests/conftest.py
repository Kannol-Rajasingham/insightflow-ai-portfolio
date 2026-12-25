import os

import mongomock
import pytest

# Tests must never use the workspace's configured database or AI service.
os.environ["MONGO_URI"] = "mongodb://127.0.0.1:27017"
os.environ["MONGO_DB_NAME"] = "insightflow_isolated_tests"
os.environ["JWT_SECRET"] = "isolated-test-key-for-insightflow-only"
os.environ["APP_ENV"] = "test"
os.environ["GROQ_API_KEY"] = ""

from database import mongodb
from routes import executive_routes
from services import audit_middleware, dataset_service
from services.rate_limits import limiter
from uploads import (
    dataset_repository,
    forecast_repository,
    recommendation_repository,
    report_repository,
    scenario_repository,
    user_repository,
)


@pytest.fixture(autouse=True)
def isolated_services(monkeypatch, tmp_path):
    db = mongomock.MongoClient().get_database("insightflow_test")
    for module in (
        mongodb, executive_routes, audit_middleware, dataset_repository,
        forecast_repository, recommendation_repository, report_repository,
        scenario_repository, user_repository,
    ):
        monkeypatch.setattr(module, "db", db)
    monkeypatch.setattr(dataset_service, "BACKEND_DIR", tmp_path)
    monkeypatch.setattr(dataset_service, "UPLOAD_DIR", tmp_path / "storage")
    limiter.reset()
    yield db
