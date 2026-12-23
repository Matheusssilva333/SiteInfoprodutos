import os
import tempfile
import pytest
from app import create_app
from app.models import db


@pytest.fixture()
def app():
    tmp_dir = tempfile.mkdtemp(prefix="ipn_test_")
    ebooks_dir = os.path.join(tmp_dir, "ebooks")
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
            "SECRET_KEY": "test-secret-key-info-power-nexus-matheus-de-souza-32b",
            "TRIAL_DAYS": 30,
            "MP_ACCESS_TOKEN": "",
            "MP_WEBHOOK_SECRET": "",
            "MP_SANDBOX_MODE": True,
            "EBOOKS_DIR": ebooks_dir,
            "AUTO_SEED": True,
        }
    )
    with app.app_context():
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def register_user(client, name="Carlos Teste", email="carlos@nexus.dev", password="Password123"):
    resp = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert resp.status_code == 201, resp.get_json()
    data = resp.get_json()
    return data["token"], data["user"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}
