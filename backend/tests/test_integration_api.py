from datetime import timedelta
from app.models import User, db, utcnow
from tests.conftest import auth_headers, register_user


def test_full_user_lifecycle_register_trial_expire_pay_restore(client, app):
    # 1. Health & meta verify branding
    meta = client.get("/api/meta").get_json()
    assert meta["site_name"] == "Info Power Nexus"
    assert meta["seller_name"] == "Matheus de Souza"
    assert meta["trial_days"] == 30
    assert len(meta["plans"]) == 3

    # 2. Register user -> 30-day free trial active
    token, user = register_user(client, name="Mariana Costa", email="mariana@nexus.dev")
    assert user["access"]["status"] == "trial"
    assert user["access"]["trial_days_remaining"] == 30

    # 3. Access ebook & videoaula during trial
    items = client.get("/api/content").get_json()["items"]
    ebook = next(i for i in items if i["content_type"] == "ebook")
    video = next(i for i in items if i["content_type"] == "videoaula")

    assert client.get(f"/api/content/{ebook['id']}", headers=auth_headers(token)).status_code == 200
    assert client.get(f"/api/content/{video['id']}", headers=auth_headers(token)).status_code == 200

    # 4. Simulate 31 days passing -> paywall locked (402)
    with app.app_context():
        u = db.session.get(User, user["id"])
        u.trial_ends_at = utcnow() - timedelta(days=1)
        db.session.commit()

    assert client.get(f"/api/content/{ebook['id']}", headers=auth_headers(token)).status_code == 402
    assert client.get(f"/api/content/{video['id']}", headers=auth_headers(token)).status_code == 402

    # 5. Create Mercado Pago preference and complete payment
    pref = client.post(
        "/api/payments/create-preference",
        json={"plan_code": "mensal"},
        headers=auth_headers(token),
    ).get_json()
    ext_ref = pref["payment"]["external_reference"]

    # Webhook approves payment
    wh = client.post(
        "/api/payments/webhook",
        json={"type": "payment", "data": {"id": "SIM-777"}, "external_reference": ext_ref, "status": "approved"},
    )
    assert wh.status_code == 200
    assert wh.get_json()["payment_status"] == "approved"

    # 6. Access restored for ebook, PDF download, and videoaula
    assert client.get(f"/api/content/{ebook['id']}", headers=auth_headers(token)).status_code == 200
    assert client.get(f"/api/content/{video['id']}", headers=auth_headers(token)).status_code == 200
    pdf = client.get(f"/api/content/{ebook['id']}/download", headers=auth_headers(token))
    assert pdf.status_code == 200
    assert pdf.data.startswith(b"%PDF")

    # 7. Payment history records the purchase with seller Matheus de Souza
    hist = client.get("/api/payments/history", headers=auth_headers(token)).get_json()
    assert hist["total"] == 1
    assert hist["payments"][0]["status"] == "approved"
    assert hist["payments"][0]["seller_name"] == "Matheus de Souza"
