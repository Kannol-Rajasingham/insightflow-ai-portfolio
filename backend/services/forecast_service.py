from datetime import datetime, timezone

import numpy as np
from bson import ObjectId
from fastapi import HTTPException

from forecasting.forecast_engine import ForecastEngine
from services.dataset_service import get_active_document, load_dataset_dataframe
from uploads.dataset_repository import get_dataset_by_id
from uploads.forecast_repository import (
    delete_forecast_run,
    get_forecast_results_by_run_id,
    get_forecast_run_by_id,
    list_forecast_runs,
    save_forecast,
)

engine = ForecastEngine()


def generate_and_save(forecast_horizon, promotions=None, user=None, dataset_id=None):
    owner_id = str(user["_id"]) if user else None
    dataset = get_dataset_by_id(dataset_id, owner_id) if dataset_id else get_active_document(user)
    if dataset is None:
        raise HTTPException(404, detail={"error": "DATASET_NOT_FOUND", "message": "The forecast's source dataset is unavailable."})

    forecast_df = engine.generate_forecast(
        historical_df=load_dataset_dataframe(dataset),
        forecast_horizon=forecast_horizon,
        promotions=promotions,
    )
    forecast_df["estimated_revenue"] = (
        forecast_df["units_sold"] * forecast_df["unit_price"] * (1 - forecast_df["discount_percentage"] / 100)
    )
    estimated_revenue = float(forecast_df["estimated_revenue"].sum())
    if not np.isfinite(estimated_revenue):
        raise ValueError("Estimated revenue exceeds the supported numeric range.")

    top_products = forecast_df.groupby(["product_id", "product_name"])["units_sold"].sum()
    product_id, product_name = top_products.idxmax()
    run_id = ObjectId()
    owner = {"owner_id": owner_id} if owner_id else {}
    run = {
        "_id": run_id,
        **owner,
        "dataset_id": str(dataset["_id"]),
        "dataset_name": dataset["filename"],
        "forecast_horizon": int(forecast_horizon),
        "generated_at": datetime.now(timezone.utc),
        "total_forecast_units": int(forecast_df["units_sold"].sum()),
        "estimated_revenue": round(estimated_revenue, 2),
        "peak_day": forecast_df.groupby("date")["units_sold"].sum().idxmax().to_pydatetime(),
        "forecast_start": forecast_df["date"].min().to_pydatetime(),
        "forecast_end": forecast_df["date"].max().to_pydatetime(),
        "top_product": {"product_id": str(product_id), "product_name": product_name},
        "promotion_summary": promotions,
    }
    rows = [
        {
            "forecast_run_id": run_id,
            **owner,
            "date": row.date.to_pydatetime(),
            "product_id": str(row.product_id),
            "product_name": row.product_name,
            "category": row.category,
            "store_id": str(row.store_id),
            "forecast_units": int(row.units_sold),
        }
        for row in forecast_df.itertuples(index=False)
    ]
    save_forecast(run, rows)
    return str(run_id)


def _serialize_run(run):
    return {
        "id": str(run["_id"]),
        "dataset_id": run.get("dataset_id"),
        "dataset_name": run.get("dataset_name"),
        "forecast_horizon": run.get("forecast_horizon"),
        "generated_at": run.get("generated_at"),
        "total_forecast_units": run.get("total_forecast_units"),
        "estimated_revenue": run.get("estimated_revenue"),
        "peak_day": run.get("peak_day"),
        "forecast_start": run.get("forecast_start"),
        "forecast_end": run.get("forecast_end"),
        "top_product": run.get("top_product"),
    }


def get_history(limit=50, user=None, dataset_id=None):
    owner_id = str(user["_id"]) if user else None
    return [
        _serialize_run(run)
        for run in list_forecast_runs(limit=limit, owner_id=owner_id, dataset_id=dataset_id)
    ]


def get_run_summary(run_id, user=None):
    owner_id = str(user["_id"]) if user else None
    run = get_forecast_run_by_id(run_id, owner_id)
    return _serialize_run(run) if run else None


def get_history_by_id(run_id, user=None):
    owner_id = str(user["_id"]) if user else None
    run = get_forecast_run_by_id(run_id, owner_id)
    if not run:
        return None
    return {
        **_serialize_run(run),
        "promotion_summary": run.get("promotion_summary"),
        "results": get_forecast_results_by_run_id(run_id, owner_id),
    }


def delete_history_run(run_id, user=None):
    owner_id = str(user["_id"]) if user else None
    return delete_forecast_run(run_id, owner_id)
