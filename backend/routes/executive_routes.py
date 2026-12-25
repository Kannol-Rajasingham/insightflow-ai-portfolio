from fastapi import APIRouter, HTTPException, Query, Form, Response, Depends
from services.executive_service import (
    compute_kpis,
    generate_inventory_recommendations,
    list_inventory_recommendations,
    generate_executive_report,
    list_reports_service,
    get_report_csv,
)
from database.mongodb import db
from services.dependencies import get_current_user

router = APIRouter(prefix="/executive", tags=["Executive"])


@router.get("/kpis")
def executive_kpis(current_user: dict = Depends(get_current_user)):
    return {"kpis": compute_kpis(current_user)}


@router.post("/recommendations/generate")
def generate_recommendations_route(current_user: dict = Depends(get_current_user)):
    rec_id = generate_inventory_recommendations(user=current_user)
    if not rec_id:
        raise HTTPException(status_code=400, detail={"error": "NO_DATA", "message": "No runs available to generate recommendations"})
    return {"recommendation_id": rec_id}


@router.get("/recommendations")
def list_recommendations_route(limit: int = Query(50, ge=1, le=100), current_user: dict = Depends(get_current_user)):
    recs = list_inventory_recommendations(limit=limit, user=current_user)
    return {"recommendations": recs}


@router.post("/reports/generate")
def generate_report_route(name: str = Form("Executive Report"), current_user: dict = Depends(get_current_user)):
    report_id = generate_executive_report(name=name, user=current_user)
    return {"report_id": report_id}


@router.get("/reports")
def list_reports_route(limit: int = Query(50, ge=1, le=100), current_user: dict = Depends(get_current_user)):
    reps = list_reports_service(limit=limit, user=current_user)
    return {"reports": reps}


@router.get("/reports/{report_id}/csv")
def get_report_csv_route(report_id: str, current_user: dict = Depends(get_current_user)):
    csv = get_report_csv(report_id, user=current_user)
    if csv is None:
        raise HTTPException(status_code=404, detail={"error": "NOT_FOUND", "message": "Report not found"})
    return Response(
        content=csv, media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="insightflow-executive-report.csv"'},
    )


@router.get("/promotion-insights")
def promotion_insights(current_user: dict = Depends(get_current_user)):
    # analyze scenario_runs collection for promotion effectiveness for current user
    docs = list(db.scenario_runs.find({"owner_id": str(current_user.get("_id"))}))
    if not docs:
        return {"best_promotion": None, "worst_promotion": None}

    best = None
    worst = None
    for d in docs:
        metrics = d.get("summary_metrics") or {}
        revenue_impact = metrics.get("estimated_revenue_after", 0) - metrics.get("estimated_revenue_before", 0)
        rec = {"scenario_name": d.get("scenario_name"), "revenue_impact": revenue_impact, "metrics": metrics}
        if best is None or revenue_impact > best["revenue_impact"]:
            best = rec
        if worst is None or revenue_impact < worst["revenue_impact"]:
            worst = rec

    return {"best_promotion": best, "worst_promotion": worst}
