import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR.parent / ".env")
load_dotenv(BACKEND_DIR / ".env")

MONGO_URI = os.getenv("MONGO_URI") or "mongodb://localhost:27017"
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "ai_sales_dashboard")

client = MongoClient(MONGO_URI, connect=False, serverSelectionTimeoutMS=5000)
db = client[MONGO_DB_NAME]


def ensure_indexes():
    db.datasets.create_index([("owner_id", 1), ("uploaded_at", -1)])
    db.forecast_runs.create_index([("owner_id", 1), ("dataset_id", 1), ("generated_at", -1)])
    db.forecast_runs.create_index([("owner_id", 1), ("generated_at", -1)])
    db.forecast_results.create_index([("forecast_run_id", 1), ("owner_id", 1)])
    db.scenario_runs.create_index([("owner_id", 1), ("created_at", -1)])
    db.recommendations.create_index([("owner_id", 1), ("generated_at", -1)])
    db.executive_reports.create_index([("owner_id", 1), ("created_at", -1)])
