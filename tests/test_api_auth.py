import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_register_and_login_success():
    email = "qa_engineer_test@bugsage.ai"
    password = "SecurePassword123!"
    
    # Register
    reg_res = client.post("/api/auth/register", json={
        "name": "QA Tester",
        "email": email,
        "password": password,
        "role": "engineer"
    })
    # Either 200 or 400 if already exists from previous test
    assert reg_res.status_code in (200, 400)

    # Login
    login_res = client.post("/api/auth/login", json={
        "email": email,
        "password": password
    })
    assert login_res.status_code == 200
    data = login_res.json()
    assert "access_token" in data
    assert data["user"]["email"] == email

    # /auth/me with Bearer token
    token = data["access_token"]
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == email

def test_login_invalid_credentials():
    res = client.post("/api/auth/login", json={
        "email": "nonexistent@bugsage.ai",
        "password": "wrongpassword"
    })
    assert res.status_code == 401

def test_protected_route_without_token():
    res = client.get("/api/auth/me")
    assert res.status_code in (401, 403)
