from tests.conftest import auth_headers, register_user


def test_register_grants_30_day_free_trial(client):
    token, user = register_user(client, name="Ana Silva", email="ana@nexus.dev")
    assert token
    assert user["email"] == "ana@nexus.dev"
    assert user["subscription_status"] == "trial"
    assert user["access"]["has_access"] is True
    assert user["access"]["trial_days_remaining"] == 30


def test_register_rejects_duplicate_email(client):
    register_user(client, email="dup@nexus.dev")
    resp = client.post(
        "/api/auth/register",
        json={"name": "Outro", "email": "dup@nexus.dev", "password": "Password123"},
    )
    assert resp.status_code == 409


def test_register_validation_errors(client):
    assert client.post("/api/auth/register", json={"name": "A", "email": "a@b.com", "password": "Password1"}).status_code == 400
    assert client.post("/api/auth/register", json={"name": "Ana", "email": "invalid", "password": "Password1"}).status_code == 400
    assert client.post("/api/auth/register", json={"name": "Ana", "email": "a@b.com", "password": "123"}).status_code == 400


def test_login_success_and_wrong_password(client):
    register_user(client, email="login@nexus.dev", password="StrongPassword!")
    bad = client.post("/api/auth/login", json={"email": "login@nexus.dev", "password": "wrong"})
    assert bad.status_code == 401

    good = client.post("/api/auth/login", json={"email": "login@nexus.dev", "password": "StrongPassword!"})
    assert good.status_code == 200
    data = good.get_json()
    assert data["seller_name"] == "Matheus de Souza"
    assert data["site_name"] == "Info Power Nexus"
    assert data["token"]


def test_me_requires_valid_jwt(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401

    token, _ = register_user(client, email="me@nexus.dev")
    resp = client.get("/api/auth/me", headers=auth_headers(token))
    assert resp.status_code == 200
    assert resp.get_json()["user"]["email"] == "me@nexus.dev"
