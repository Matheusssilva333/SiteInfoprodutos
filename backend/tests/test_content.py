from datetime import timedelta
from app.models import User, db, utcnow
from tests.conftest import auth_headers, register_user


def test_public_catalog_returns_ebooks_and_videoaulas(client):
    resp = client.get("/api/content")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["total"] == 6
    assert data["seller_name"] == "Matheus de Souza"
    # Preview must NOT leak full download_url or video_url
    for item in data["items"]:
        assert "download_url" not in item
        assert "video_url" not in item

    ebooks = client.get("/api/content?type=ebook").get_json()
    videos = client.get("/api/content?type=videoaula").get_json()
    assert ebooks["total"] == 3
    assert videos["total"] == 3


def test_protected_content_requires_auth(client):
    items = client.get("/api/content").get_json()["items"]
    resp = client.get(f"/api/content/{items[0]['id']}")
    assert resp.status_code == 401


def test_trial_user_can_read_content_and_download_ebook_pdf(client):
    token, _ = register_user(client, email="trial@nexus.dev")
    ebooks = client.get("/api/content?type=ebook").get_json()["items"]
    ebook_id = ebooks[0]["id"]

    detail = client.get(f"/api/content/{ebook_id}", headers=auth_headers(token))
    assert detail.status_code == 200
    item = detail.get_json()["item"]
    assert len(item["chapters"]) >= 3
    assert item["download_url"] == f"/api/content/{ebook_id}/download"

    pdf_resp = client.get(item["download_url"], headers=auth_headers(token))
    assert pdf_resp.status_code == 200
    assert pdf_resp.data[:4] == b"%PDF"


def test_expired_trial_returns_402_payment_required(client, app):
    token, user = register_user(client, email="expired@nexus.dev")
    with app.app_context():
        db_user = db.session.get(User, user["id"])
        db_user.trial_ends_at = utcnow() - timedelta(days=1)
        db.session.commit()

    items = client.get("/api/content").get_json()["items"]
    ebook_id = next(i["id"] for i in items if i["content_type"] == "ebook")
    video_id = next(i["id"] for i in items if i["content_type"] == "videoaula")

    r_ebook = client.get(f"/api/content/{ebook_id}", headers=auth_headers(token))
    assert r_ebook.status_code == 402
    assert r_ebook.get_json()["code"] == "PAYMENT_REQUIRED"

    r_download = client.get(f"/api/content/{ebook_id}/download", headers=auth_headers(token))
    assert r_download.status_code == 402

    r_video = client.get(f"/api/content/{video_id}", headers=auth_headers(token))
    assert r_video.status_code == 402
