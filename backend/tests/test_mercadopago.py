import hashlib
import hmac
from datetime import timedelta
from unittest.mock import MagicMock, patch
from app.config import PLANS
from app.mercadopago_svc import build_preference_payload, verify_webhook_signature
from app.models import Payment, User, db, utcnow
from tests.conftest import auth_headers, register_user


def test_preference_payload_contains_seller_and_site_metadata():
    payload = build_preference_payload(
        external_reference="IPN-1-MENSAL-ABC",
        plan=PLANS["mensal"],
        user_name="João Ferreira",
        user_email="joao@nexus.dev",
        user_id=1,
        frontend_url="http://localhost:4200",
        backend_url="http://localhost:5000",
        seller_name="Matheus de Souza",
        site_name="Info Power Nexus",
    )
    assert payload["items"][0]["currency_id"] == "BRL"
    assert payload["items"][0]["unit_price"] == 49.90
    assert "Info Power Nexus" in payload["items"][0]["title"]
    assert "Matheus de Souza" in payload["items"][0]["description"]
    assert payload["metadata"]["seller_name"] == "Matheus de Souza"
    assert payload["statement_descriptor"] == "INFO POWER NEXUS"
    assert payload["external_reference"] == "IPN-1-MENSAL-ABC"


def test_webhook_hmac_signature_validation(app):
    secret = "wh-secret-test"
    app.config["MP_WEBHOOK_SECRET"] = secret
    data_id = "99887766"
    req_id = "req-123"
    ts = "1700000000"
    manifest = f"id:{data_id};request-id:{req_id};ts:{ts};"
    sig = hmac.new(secret.encode(), manifest.encode(), hashlib.sha256).hexdigest()

    with app.app_context():
        assert verify_webhook_signature(f"ts={ts},v1={sig}", req_id, data_id) is True
        assert verify_webhook_signature(f"ts={ts},v1=deadbeef", req_id, data_id) is False
        assert verify_webhook_signature(None, req_id, data_id) is False


def test_create_preference_sandbox_and_simulate_approval(client, app):
    token, user = register_user(client, email="buyer@nexus.dev")
    # Expire trial first
    with app.app_context():
        u = db.session.get(User, user["id"])
        u.trial_ends_at = utcnow() - timedelta(days=2)
        db.session.commit()

    # Confirm locked
    ebooks = client.get("/api/content?type=ebook").get_json()["items"]
    assert client.get(f"/api/content/{ebooks[0]['id']}", headers=auth_headers(token)).status_code == 402

    # Create Mercado Pago preference
    pref_resp = client.post(
        "/api/payments/create-preference",
        json={"plan_code": "trimestral"},
        headers=auth_headers(token),
    )
    assert pref_resp.status_code == 201
    pref_data = pref_resp.get_json()
    assert pref_data["seller_name"] == "Matheus de Souza"
    assert pref_data["site_name"] == "Info Power Nexus"
    assert pref_data["payment"]["amount"] == 119.90
    ext_ref = pref_data["payment"]["external_reference"]

    # Simulate sandbox approval
    approve_resp = client.post(
        "/api/payments/simulate-approval",
        json={"external_reference": ext_ref},
        headers=auth_headers(token),
    )
    assert approve_resp.status_code == 200
    assert approve_resp.get_json()["payment"]["status"] == "approved"
    assert approve_resp.get_json()["access"]["status"] == "active"

    # Content must now be unlocked!
    unlocked = client.get(f"/api/content/{ebooks[0]['id']}", headers=auth_headers(token))
    assert unlocked.status_code == 200


def test_live_mercadopago_api_call_and_webhook_activation(client, app):
    token, user = register_user(client, email="live@nexus.dev")
    app.config["MP_ACCESS_TOKEN"] = "TEST-fake-unit-token"
    app.config["MP_SANDBOX_MODE"] = False

    fake_pref_resp = MagicMock()
    fake_pref_resp.raise_for_status.return_value = None
    fake_pref_resp.json.return_value = {
        "id": "MP-PREF-LIVE-001",
        "init_point": "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=MP-PREF-LIVE-001",
        "sandbox_init_point": "https://sandbox.mercadopago.com.br/checkout/v1/redirect?pref_id=MP-PREF-LIVE-001",
    }

    with patch("app.mercadopago_svc.requests.post", return_value=fake_pref_resp) as mock_post:
        resp = client.post(
            "/api/payments/create-preference",
            json={"plan_code": "anual"},
            headers=auth_headers(token),
        )
        assert resp.status_code == 201
        mock_post.assert_called_once()
        ext_ref = resp.get_json()["payment"]["external_reference"]

    # Simulation endpoint must be blocked when MP_SANDBOX_MODE is False
    sim_resp = client.post(
        "/api/payments/simulate-approval",
        json={"external_reference": ext_ref},
        headers=auth_headers(token),
    )
    assert sim_resp.status_code == 403

    # Webhook queries Mercado Pago API and activates user subscription
    fake_pay_resp = MagicMock()
    fake_pay_resp.raise_for_status.return_value = None
    fake_pay_resp.json.return_value = {
        "id": 123456789,
        "status": "approved",
        "external_reference": ext_ref,
    }

    with patch("app.mercadopago_svc.requests.get", return_value=fake_pay_resp):
        wh_resp = client.post(
            "/api/payments/webhook?topic=payment&data.id=123456789",
            json={"type": "payment", "data": {"id": "123456789"}},
        )
        assert wh_resp.status_code == 200
        assert wh_resp.get_json()["payment_status"] == "approved"

    with app.app_context():
        db_user = db.session.get(User, user["id"])
        assert db_user.subscription_status == "active"
        assert db_user.current_plan == "anual"
        pay = Payment.query.filter_by(external_reference=ext_ref).first()
        assert pay.status == "approved"
        assert pay.mp_payment_id == "123456789"
