import csv
import io
from datetime import datetime, timezone

from uploads.recommendation_repository import (
    create_recommendation,
    list_recommendations,
)
from uploads.report_repository import (
    create_report,
    list_reports,
    get_report_by_id,
)
from services.forecast_service import get_history, get_history_by_id
from services.insights_service import generate_recommendations as insights_generate
from services.dataset_service import get_active_document, get_dataset_analytics


def compute_kpis(user: dict = None):
    dataset = get_active_document(user)
    analytics = get_dataset_analytics(dataset)
    runs = get_history(limit=1, user=user, dataset_id=str(dataset["_id"]))

    latest_run = runs[0] if runs else None

    kpis = {
        "revenue_opportunity": analytics.get("totalRevenue", 0),
        "forecasted_revenue": latest_run.get("estimated_revenue") if latest_run else None,
        "fast_growing_products": [],
        "slow_moving_products": [],
        "stockout_risk": [],
        "promotion_candidates": [],
    }

    # attempt to compute product lists from latest run
    if latest_run:
        details = get_history_by_id(latest_run["id"], user=user)
        rows = details.get("results", []) if details else []
        recs = insights_generate(rows)
        kpis["fast_growing_products"] = recs.get("fast_growing_products", [])
        kpis["slow_moving_products"] = recs.get("slow_moving_products", [])
        kpis["stockout_risk"] = recs.get("products_at_risk_of_stockout", [])
        kpis["promotion_candidates"] = recs.get("promotion_candidates", [])

    return kpis


def generate_inventory_recommendations(user: dict = None):
    # Simple rules-based inventory recommendations using latest forecast
    dataset = get_active_document(user)
    runs = get_history(limit=1, user=user, dataset_id=str(dataset["_id"]))
    if not runs:
        return None

    latest = runs[0]
    details = get_history_by_id(latest["id"], user=user)
    if not details or not details["results"]:
        return None
    rows = details["results"]

    # aggregate forecast per product
    prod_totals = {}
    for r in rows:
        pid = r.get("product_id")
        prod_totals[pid] = prod_totals.get(pid, 0) + int(r.get("forecast_units", 0))

    recommendations = {
        "reorder_immediately": [],
        "reorder_soon": [],
        "overstock_risk": [],
        "inventory_reduction_candidate": [],
    }

    for pid, units in prod_totals.items():
        if units > 1000:
            recommendations["reorder_immediately"].append(pid)
        elif units > 500:
            recommendations["reorder_soon"].append(pid)
        elif units < 50:
            recommendations["inventory_reduction_candidate"].append(pid)
        if units < 50:
            recommendations["overstock_risk"].append(pid)

    # store in DB
    doc = {
        "generated_at": datetime.now(timezone.utc),
        "based_on_run": latest["id"],
        "recommendations": recommendations,
    }
    if user:
        doc["owner_id"] = str(user.get("_id"))

    res = create_recommendation(doc)
    return str(res.inserted_id)


def list_inventory_recommendations(limit=50, user: dict = None):
    owner_id = str(user.get("_id")) if user else None
    docs = list_recommendations(limit=limit, owner_id=owner_id)
    return [
        {
            "id": str(d.get("_id")),
            "generated_at": d.get("generated_at"),
            "based_on_run": d.get("based_on_run"),
            "recommendations": d.get("recommendations"),
        }
        for d in docs
    ]


def generate_executive_report(name="Executive Report", user: dict = None):
    kpis = compute_kpis(user)
    recs = list_inventory_recommendations(limit=1, user=user)
    runs = get_history(limit=5, user=user)

    # build CSV
    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(["KPI", "Value"])
    for k, v in kpis.items():
        writer.writerow([k, v])

    writer.writerow([])
    writer.writerow(["Recent Forecast Runs"])
    writer.writerow(["id", "generated_at", "total_forecast_units"])
    for r in runs:
        writer.writerow([r.get("id"), r.get("generated_at"), r.get("total_forecast_units")])

    csv_content = output.getvalue()

    doc = {
        "name": name,
        "created_at": datetime.now(timezone.utc),
        "kpis": kpis,
        "recommendations": recs,
        "csv": csv_content,
    }
    if user:
        doc["owner_id"] = str(user.get("_id"))

    res = create_report(doc)
    return str(res.inserted_id)


def list_reports_service(limit=50, user: dict = None):
    owner_id = str(user.get("_id")) if user else None
    docs = list_reports(limit=limit, owner_id=owner_id)
    return [
        {
            "id": str(d.get("_id")),
            "name": d.get("name"),
            "created_at": d.get("created_at"),
        }
        for d in docs
    ]


def get_report_csv(report_id, user: dict = None):
    doc = get_report_by_id(report_id, owner_id=str(user.get("_id")) if user else None)
    if not doc:
        return None
    return doc.get("csv")
