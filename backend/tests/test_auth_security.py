from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_no_token_fails_for_protected_routes():
    response = client.get("/datasets")
    assert response.status_code == 401
    assert response.json()["detail"]["error"] == "AUTH_REQUIRED"


def test_register_and_login_flow_creates_token():
    email = "secure_user@example.com"
    password = "TestPass123!"
    registration = client.post("/auth/register", json={"email": email, "password": password, "name": "Secure User"})
    assert registration.status_code == 200, registration.text
    assert registration.json()["user"]["email"] == email
    duplicate = client.post("/auth/register", json={"email": email.upper(), "password": password})
    assert duplicate.status_code == 400

    body = client.post("/auth/login", json={"email": email.upper(), "password": password}).json()
    assert body["token_type"] == "bearer"
    assert client.get("/datasets", headers={"Authorization": f"Bearer {body['access_token']}"}).status_code == 200

    short = client.post("/auth/register", json={"email": "sample@example.com", "password": "short"})
    assert short.status_code == 422
