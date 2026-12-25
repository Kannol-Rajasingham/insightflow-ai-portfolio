import logging
import os
import warnings
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

import pandas as pd
from fastapi import HTTPException, UploadFile

from forecasting.data_validator import normalize_sales_columns
from services.analytics_service import analytics_to_camel, compute_analytics
from uploads.dataset_repository import (
    create_dataset,
    delete_dataset as repo_delete_dataset,
    get_active_dataset,
    get_active_dataset_for_user,
    get_dataset_by_id,
    list_datasets,
    list_datasets_for_user,
    serialize_dataset,
    set_active as repo_set_active,
)

logger = logging.getLogger(__name__)
BACKEND_DIR = Path(__file__).resolve().parents[1]
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR") or BACKEND_DIR / "storage").resolve()
MAX_CSV_BYTES = 50 * 1024 * 1024


def _error(status_code, error, message):
    raise HTTPException(status_code, detail={"error": error, "message": message})


def _dataset_path(file_path):
    path = Path(file_path.replace(chr(92), "/"))
    if path.parts[:1] == ("storage",):
        return UPLOAD_DIR / path.name
    return BACKEND_DIR / path


def _read_csv_file(file_path):
    path = _dataset_path(file_path)
    if not path.is_file():
        _error(404, "FILE_NOT_FOUND", "The dataset file is unavailable. Upload the CSV again.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", pd.errors.ParserWarning)
            return pd.read_csv(path, index_col=False, dtype={"store_id": "string", "product_id": "string"})
    except (UnicodeError, ValueError, pd.errors.ParserWarning):
        _error(400, "INVALID_CSV", "The file could not be read as a UTF-8 CSV.")


def _remove_upload(path):
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.exception("Could not remove an uncommitted upload")


def upload_dataset(file: UploadFile, user: dict = None) -> dict:
    filename = (file.filename or "").replace(chr(92), "/").rsplit("/", 1)[-1]
    if Path(filename).suffix.lower() != ".csv":
        _error(400, "INVALID_FILE_TYPE", "Only CSV files are supported.")
    if len(filename) > 255:
        _error(400, "INVALID_FILE_TYPE", "The filename must be 255 characters or fewer.")
    if file.size is not None and file.size > MAX_CSV_BYTES:
        _error(413, "FILE_TOO_LARGE", "CSV files must be 50 MiB or smaller.")

    owner_id = str(user["_id"]) if user else None
    relative_path = Path("storage") / f"{uuid4().hex}.csv"
    path = UPLOAD_DIR / relative_path.name
    path.parent.mkdir(parents=True, exist_ok=True)

    try:
        size = 0
        with path.open("xb") as destination:
            while chunk := file.file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_CSV_BYTES:
                    _error(413, "FILE_TOO_LARGE", "CSV files must be 50 MiB or smaller.")
                destination.write(chunk)
        df = normalize_sales_columns(_read_csv_file(str(path)))
        analytics = analytics_to_camel(compute_analytics(df))
    except ValueError as exc:
        _remove_upload(path)
        _error(400, "VALIDATION_ERROR", str(exc))
    except Exception:
        _remove_upload(path)
        raise

    dataset_doc = {
        "filename": filename,
        "file_path": relative_path.as_posix(),
        "uploaded_at": datetime.now(timezone.utc),
        "is_active": False,
        "analytics": analytics,
    }
    if owner_id:
        dataset_doc["owner_id"] = owner_id

    created = create_dataset(dataset_doc)
    active = repo_set_active(created.inserted_id, owner_id)
    if not active:
        _error(409, "DATASET_NOT_FOUND", "The uploaded dataset is no longer available.")
    return {
        "message": "Dataset uploaded successfully",
        "dataset": serialize_dataset(active),
        "analytics": analytics,
    }


def get_all_datasets(user: dict = None) -> list:
    docs = list_datasets_for_user(str(user["_id"])) if user else list_datasets()
    return [serialize_dataset(doc) for doc in docs]


def get_active_document(user: dict = None) -> dict:
    doc = get_active_dataset_for_user(str(user["_id"])) if user else get_active_dataset()
    if not doc:
        _error(404, "NO_ACTIVE_DATASET", "No active dataset found. Upload a dataset first.")
    return doc


def get_active(user: dict = None) -> dict:
    return serialize_dataset(get_active_document(user))


def set_active_dataset(dataset_id: str, user: dict = None) -> dict:
    owner_id = str(user["_id"]) if user else None
    doc = get_dataset_by_id(dataset_id, owner_id)
    if not doc:
        _error(404, "DATASET_NOT_FOUND", "Dataset not found.")
    file_path = _dataset_path(doc["file_path"])
    if not file_path.is_file():
        _error(404, "FILE_NOT_FOUND", "The dataset file is unavailable. Upload the CSV again.")
    updated = repo_set_active(dataset_id, owner_id)
    if not updated:
        _error(404, "DATASET_NOT_FOUND", "Dataset not found.")
    return {"message": "Active dataset updated successfully", "dataset": serialize_dataset(updated)}


def delete_dataset_by_id(dataset_id: str, user: dict = None) -> dict:
    owner_id = str(user["_id"]) if user else None
    result = repo_delete_dataset(dataset_id, owner_id)
    if not result or result.modified_count == 0:
        _error(404, "DATASET_NOT_FOUND", "Dataset not found.")
    return {"message": "Dataset deleted successfully"}


def load_active_dataframe(user: dict = None) -> pd.DataFrame:
    return load_dataset_dataframe(get_active_document(user))


def load_dataset_dataframe(doc: dict) -> pd.DataFrame:
    return _read_csv_file(doc["file_path"])


def get_active_analytics(user: dict = None) -> dict:
    return get_dataset_analytics(get_active_document(user))


def get_dataset_analytics(doc: dict) -> dict:
    analytics = doc.get("analytics")
    if analytics and "averageUnitRevenue" in analytics:
        return analytics
    try:
        df = normalize_sales_columns(load_dataset_dataframe(doc))
        return analytics_to_camel(compute_analytics(df))
    except ValueError as exc:
        _error(400, "VALIDATION_ERROR", str(exc))


def get_active_products(user: dict = None) -> list:
    try:
        df = normalize_sales_columns(load_active_dataframe(user))
    except ValueError as exc:
        _error(400, "VALIDATION_ERROR", str(exc))
    products = df.sort_values("date").drop_duplicates("product_id", keep="last")
    return products[["product_id", "product_name"]].to_dict("records")
