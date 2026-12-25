import json
from datetime import date, timedelta
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from groq import NotFoundError
from httpx import Request, Response

import main
from main import app

client = TestClient(app)


def create_account(email):
    form = {"email": email, "password": "test-password-123"}
    response = client.post("/auth/register", json=form)
    assert response.status_code == 200, response.text
    login = client.post("/auth/login", json=form)
    assert login.status_code == 200, login.text
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def sales_csv(product="001", price=3, days=35):
    columns = "date,store_id,store_location,store_size,product_id,product_name,category,units_sold,unit_price,revenue,promotion,discount_percentage"
    rows = [
        f"{date(2025, 12, 1) + timedelta(days=day)},01,Urban,Large,{product},Milk,Dairy,4,{price},{4*price},0,0"
        for day in range(days)
    ]
    return "\n".join([columns, *rows]).encode()


def upload(headers, data):
    return client.post("/datasets/upload", files={"file": ("sales.csv", data, "text/csv")}, headers=headers)


@pytest.fixture
def owner():
    return create_account("owner@example.com")


def test_health_check():
    with TestClient(app) as running_app:
        response = running_app.get("/forecast/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "message": "Forecast API running"}


def test_unauthorized_access():
    assert client.get("/datasets").status_code == 401
    assert client.get("/forecast/debug").status_code == 404


def test_upload_preserves_same_named_datasets_and_rejects_invalid_replacement(owner):
    original = upload(owner, sales_csv())
    assert original.status_code == 200, original.text
    dataset = original.json()["dataset"]
    assert "file_path" not in dataset
    assert dataset["analytics"]["totalProducts"] == 140
    assert dataset["analytics"]["averageUnitRevenue"] == 3

    invalid = upload(owner, sales_csv().replace(b",12,0,0", b",inf,0,0"))
    assert invalid.status_code == 400
    assert client.get("/datasets/active", headers=owner).json()["dataset"]["id"] == dataset["id"]

    replacement = upload(owner, sales_csv(product="002"))
    assert replacement.status_code == 200, replacement.text
    assert client.get("/datasets/active/products", headers=owner).json()["products"][0]["product_id"] == "002"

    assert client.post(f"/datasets/set-active/{dataset['id']}", headers=owner).status_code == 200
    assert client.get("/datasets/active/products", headers=owner).json()["products"][0]["product_id"] == "001"
    active_flags = [row["is_active"] for row in client.get("/datasets", headers=owner).json()["datasets"]]
    assert active_flags.count(True) == 1


def test_forecast_scenario_and_owner_isolation(owner):
    other = create_account("other@example.com")
    assert upload(owner, sales_csv()).status_code == 200
    dataset = client.get("/datasets/active", headers=owner).json()["dataset"]
    assert client.get("/datasets", headers=other).json()["datasets"] == []
    assert client.post(f"/datasets/set-active/{dataset['id']}", headers=other).status_code == 404
    assert client.delete(f"/datasets/{dataset['id']}", headers=other).status_code == 404
    assert client.post("/forecast/generate", data={"forecast_horizon": 7}, headers=other).status_code == 404
    assert client.post("/forecast/generate", data={"forecast_horizon": 0}, headers=owner).status_code == 422
    malformed = {"forecast_horizon": 7, "promotions": "{}"}
    assert client.post("/forecast/generate", data=malformed, headers=owner).status_code == 400

    forecast = client.post("/forecast/generate", data={"forecast_horizon": 7}, headers=owner)
    assert forecast.status_code == 200, forecast.text
    run_id = forecast.json()["forecast_run_id"]
    run = client.get(f"/forecast/history/{run_id}", headers=owner).json()["run"]
    assert run["dataset_id"] == dataset["id"]
    assert len(run["results"]) == 7
    assert run["results"][0]["product_name"] == "Milk"
    assert client.get(f"/forecast/history/{run_id}", headers=other).status_code == 404

    assert upload(owner, sales_csv(product="002", price=20)).status_code == 200
    scenario = client.post("/forecast/scenario", headers=owner, data={
        "scenario_name": "Weekend offer", "forecast_run_id": run_id,
        "promotion_configuration": (
            '[{"product_id":"001","start_date":"2026-01-06","end_date":"2026-01-07","discount_percentage":10}]'
        ),
    })
    assert scenario.status_code == 200, scenario.text
    scenario_id = scenario.json()["scenario_id"]
    scenario_run_id = scenario.json()["scenario_forecast_run_id"]
    details = client.get(f"/forecast/history/{scenario_run_id}", headers=owner).json()["run"]
    assert details["dataset_id"] == dataset["id"]
    assert {row["product_id"] for row in details["results"]} == {"001"}
    assert client.get("/forecast/compare", headers=owner, params={"run_a": run_id, "run_b": scenario_run_id}).status_code == 200
    assert client.post(f"/forecast/scenario/{scenario_id}/run", headers=other).status_code == 404
    assert client.post(f"/forecast/scenario/{scenario_id}/run", headers=owner).status_code == 200


def test_global_dataset_is_not_visible_to_logged_in_user(owner, isolated_services):
    isolated_services.datasets.insert_one({"is_active": True, "filename": "global.csv"})
    assert client.get("/datasets/active", headers=owner).status_code == 404


def test_ai_assistant_uses_aggregated_active_dataset(owner, monkeypatch):
    dataset = sales_csv() + b"\n2026-01-04,01,Urban,Large,002,Bread,Bakery,1,2,2,0,0"
    assert upload(owner, dataset).status_code == 200
    assert client.post("/ask-ai", headers=owner, json={"question": "What sold?"}).status_code == 503
    monkeypatch.delenv("GROQ_MODEL", raising=False)

    def complete(**request):
        assert request["model"] == "openai/gpt-oss-20b"
        assert request["reasoning_effort"] == "low"
        context = json.loads(request["messages"][1]["content"])
        assert context["analytics"]["dataset_totals"] == {
            "total_revenue": 422,
            "total_units_sold": 141,
            "average_revenue_per_unit": 2.99,
        }
        assert {"category": "Dairy", "category_revenue": 420} in context["analytics"]["categories"]
        assert context["question"] == "What sold?"
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content="You sold 141 units."))])

    monkeypatch.setattr(main, "client", SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=complete))))
    response = client.post("/ask-ai", headers=owner, json={"question": "  What sold? "})
    assert response.status_code == 200
    assert response.json() == {"response": "You sold 141 units."}

    def unavailable(**request):
        assert request["model"] == "custom-model"
        assert "reasoning_effort" not in request
        provider_response = Response(404, request=Request("POST", "https://api.groq.com/openai/v1/chat/completions"))
        raise NotFoundError("Model not found", response=provider_response, body=None)

    monkeypatch.setenv("GROQ_MODEL", "custom-model")
    monkeypatch.setattr(main.client.chat.completions, "create", unavailable)
    response = client.post("/ask-ai", headers=owner, json={"question": "What sold?"})
    assert response.status_code == 503
    assert "GROQ_MODEL" in response.json()["detail"]
