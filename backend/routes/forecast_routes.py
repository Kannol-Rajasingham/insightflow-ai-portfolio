import json
import logging
from collections import defaultdict

import numpy as np
import pandas as pd
from fastapi import APIRouter, Depends, Form, HTTPException, Query
from pymongo.errors import PyMongoError

from forecasting.forecast_engine import MAX_HORIZON
from services.dataset_service import load_active_dataframe
from services.dependencies import get_current_user
from services.forecast_service import (
    delete_history_run, generate_and_save, get_history, get_history_by_id, get_run_summary,
)
from services.insights_service import generate_recommendations
from uploads.scenario_repository import (
    create_scenario_run, delete_scenario, get_scenario_by_id, list_scenarios, record_scenario_execution,
)

router = APIRouter(tags=["Forecast"])
logger = logging.getLogger(__name__)


def _error(status, code, message):
    return HTTPException(status, detail={"error": code, "message": message})


def _promotions(payload):
    try:
        data = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise _error(400, "VALIDATION_ERROR", "Invalid promotions JSON.") from exc
    if not isinstance(data, list):
        raise _error(400, "VALIDATION_ERROR", "Promotions must be a list.")
    return data


def _generate_run(user, horizon, promotions, dataset_id=None):
    try:
        return generate_and_save(horizon, promotions, user, dataset_id=dataset_id)
    except (HTTPException, PyMongoError):
        raise
    except ValueError as exc:
        raise _error(400, "VALIDATION_ERROR", str(exc)) from exc
    except Exception as exc:
        logger.exception("Forecast generation failed")
        raise _error(500, "FORECAST_ERROR", "The model could not generate this forecast.") from exc


def _scenario_forecast(base, promotions, user):
    dataset_id = base.get("dataset_id")
    if not dataset_id or base.get("estimated_revenue") is None:
        raise _error(409, "LEGACY_BASELINE", "Generate a new baseline forecast before running this scenario.")
    run_id = _generate_run(user, base["forecast_horizon"], promotions, dataset_id=dataset_id)
    run = get_run_summary(run_id, user)
    before, after = base["total_forecast_units"], run["total_forecast_units"]
    return run_id, {
        "total_before": before,
        "total_after": after,
        "demand_change_pct": round((after - before) / before * 100, 2) if before else None,
        "estimated_revenue_before": base["estimated_revenue"],
        "estimated_revenue_after": run["estimated_revenue"],
    }


@router.get("/health")
def health_check():
    return {"status": "ok", "message": "Forecast API running"}


@router.post("/generate")
def generate_forecast(
    forecast_horizon: int = Form(..., ge=1, le=MAX_HORIZON),
    promotions: str = Form("[]", max_length=50_000),
    current_user: dict = Depends(get_current_user),
):
    run_id = _generate_run(current_user, forecast_horizon, _promotions(promotions))
    return {"message": "Forecast generated and saved", "forecast_run_id": run_id}


@router.get("/history")
def forecast_history(
    limit: int = Query(50, ge=1, le=100),
    dataset_id: str | None = Query(None, max_length=24),
    current_user: dict = Depends(get_current_user),
):
    return {"runs": get_history(limit=limit, user=current_user, dataset_id=dataset_id)}


@router.get("/history/{run_id}")
def forecast_history_detail(run_id: str, current_user: dict = Depends(get_current_user)):
    run = get_history_by_id(run_id, current_user)
    if not run:
        raise _error(404, "NOT_FOUND", "Forecast run not found.")
    run["recommendations"] = generate_recommendations(run["results"])
    return {"run": run}


@router.get("/history/{run_id}/metrics")
def get_forecast_metrics(run_id: str, current_user: dict = Depends(get_current_user)):
    run = get_history_by_id(run_id, current_user)
    if not run:
        raise _error(404, "NOT_FOUND", "Forecast run not found.")
    if not run["results"]:
        return {"mape": None, "rmse": None, "message": "No forecast results to evaluate."}

    actuals = load_active_dataframe(current_user)
    forecast = pd.DataFrame(run["results"])
    keys = ["date", "product_id", "store_id"]
    for df in (actuals, forecast):
        df["date"] = pd.to_datetime(df["date"], format="mixed", utc=True).dt.normalize()
        for column in ("product_id", "store_id"):
            df[column] = df[column].astype("string").str.strip()

    actuals["units_sold"] = pd.to_numeric(actuals["units_sold"], errors="coerce").astype(float)
    actuals = actuals.drop_duplicates().groupby(keys)["units_sold"].sum(min_count=1).reset_index()
    forecast = forecast.groupby(keys)["forecast_units"].sum().reset_index()
    merged = actuals.merge(forecast, on=keys).dropna(subset=["units_sold"])
    if merged.empty:
        return {"mape": None, "rmse": None, "message": "No matching dates, products, and stores in the active dataset."}

    abs_error = (merged["units_sold"] - merged["forecast_units"]).abs()
    nonzero = merged["units_sold"] > 0
    mape = (abs_error[nonzero] / merged.loc[nonzero, "units_sold"]).mean() * 100
    return {
        "rmse": round(float(np.sqrt(np.square(abs_error).mean())), 2),
        "mape": round(float(mape), 2) if nonzero.any() else None,
        "overlap_records": len(merged),
    }


@router.get("/compare")
def compare_runs(run_a: str, run_b: str, current_user: dict = Depends(get_current_user)):
    a = get_history_by_id(run_a, current_user)
    b = get_history_by_id(run_b, current_user)
    if not a or not b:
        raise _error(404, "NOT_FOUND", "One or both forecast runs were not found.")
    if a["dataset_id"] and b["dataset_id"] and a["dataset_id"] != b["dataset_id"]:
        raise _error(409, "DATASET_MISMATCH", "Choose two forecasts generated from the same dataset.")

    def totals(run):
        counts = defaultdict(int)
        for row in run["results"]:
            counts[str(row["product_id"])] += row["forecast_units"]
        return counts

    counts_a, counts_b = totals(a), totals(b)
    comparison = []
    for product in sorted(counts_a.keys() | counts_b.keys()):
        before, after = counts_a[product], counts_b[product]
        comparison.append({
            "product_id": product, "a": before, "b": after,
            "change_pct": round((after - before) / before * 100, 2) if before else None,
        })
    top_changed = sorted(comparison, key=lambda row: abs(row["b"] - row["a"]), reverse=True)[:10]
    return {"comparison": comparison, "top_changed": top_changed}


@router.post("/scenario")
def run_scenario(
    scenario_name: str = Form(..., max_length=100),
    forecast_run_id: str = Form(...),
    promotion_configuration: str = Form("[]", max_length=50_000),
    current_user: dict = Depends(get_current_user),
):
    scenario_name = scenario_name.strip()
    if not scenario_name:
        raise _error(400, "VALIDATION_ERROR", "Enter a scenario name.")
    promotions = _promotions(promotion_configuration)
    baseline = get_run_summary(forecast_run_id, current_user)
    if not baseline:
        raise _error(404, "NOT_FOUND", "Baseline forecast run not found.")

    run_id, metrics = _scenario_forecast(baseline, promotions, current_user)
    result = create_scenario_run({
        "scenario_name": scenario_name,
        "forecast_run_id": forecast_run_id,
        "promotion_configuration": promotions,
        "summary_metrics": metrics,
        "scenario_forecast_run_id": run_id,
        "owner_id": str(current_user["_id"]),
    })
    return {
        "message": "Scenario run saved",
        "scenario_id": str(result.inserted_id),
        "scenario_forecast_run_id": run_id,
    }


@router.get("/scenarios")
def list_saved_scenarios(
    limit: int = Query(50, ge=1, le=100), current_user: dict = Depends(get_current_user),
):
    docs = list_scenarios(limit=limit, owner_id=str(current_user["_id"]))
    return {"scenarios": [{
        "id": str(doc["_id"]),
        "scenario_name": doc.get("scenario_name"),
        "created_at": doc.get("created_at"),
        "forecast_run_id": doc.get("forecast_run_id"),
        "scenario_forecast_run_id": doc.get("last_executed_run_id") or doc.get("scenario_forecast_run_id"),
        "summary_metrics": doc.get("summary_metrics"),
    } for doc in docs]}


@router.post("/scenario/{scenario_id}/run")
def run_saved_scenario(scenario_id: str, current_user: dict = Depends(get_current_user)):
    owner_id = str(current_user["_id"])
    scenario = get_scenario_by_id(scenario_id, owner_id=owner_id)
    if not scenario:
        raise _error(404, "NOT_FOUND", "Scenario not found.")
    baseline = get_run_summary(scenario.get("forecast_run_id"), current_user)
    if not baseline:
        raise _error(404, "NOT_FOUND", "Baseline forecast run not found.")

    run_id, metrics = _scenario_forecast(baseline, scenario.get("promotion_configuration") or [], current_user)
    record_scenario_execution(scenario["_id"], owner_id, run_id, metrics)
    return {"message": "Scenario executed", "scenario_forecast_run_id": run_id}


@router.delete("/history/{run_id}")
def delete_history(run_id: str, current_user: dict = Depends(get_current_user)):
    result = delete_history_run(run_id, current_user)
    if not result or not result.deleted_count:
        raise _error(404, "NOT_FOUND", "Forecast run not found.")
    return {"message": "Forecast run deleted"}


@router.delete("/scenarios/{scenario_id}")
def delete_saved_scenario(scenario_id: str, current_user: dict = Depends(get_current_user)):
    result = delete_scenario(scenario_id, owner_id=str(current_user["_id"]))
    if not result or not result.deleted_count:
        raise _error(404, "NOT_FOUND", "Scenario not found.")
    return {"message": "Scenario deleted"}
