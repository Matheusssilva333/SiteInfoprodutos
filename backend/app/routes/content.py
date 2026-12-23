import json
import os
from flask import Blueprint, current_app, g, jsonify, request, send_from_directory
from ..config import PLANS
from ..models import ContentItem, db
from ..security import content_access_required

content_bp = Blueprint("content", __name__, url_prefix="/api")


def serialize_preview(item: ContentItem) -> dict:
    return {
        "id": item.id,
        "slug": item.slug,
        "title": item.title,
        "subtitle": item.subtitle,
        "description": item.description,
        "content_type": item.content_type,
        "category": item.category,
        "level": item.level,
        "author": item.author,
        "cover_gradient": item.cover_gradient,
        "duration_or_pages": item.duration_or_pages,
        "is_featured": item.is_featured,
        "chapters_count": len(json.loads(item.chapters_json or "[]")),
    }


def serialize_full(item: ContentItem) -> dict:
    data = serialize_preview(item)
    data["chapters"] = json.loads(item.chapters_json or "[]")
    data["video_url"] = item.video_url
    data["ebook_filename"] = item.ebook_filename
    data["download_url"] = f"/api/content/{item.id}/download" if item.ebook_filename else None
    return data


@content_bp.get("/meta")
def meta():
    return jsonify(
        {
            "site_name": current_app.config["SITE_NAME"],
            "seller_name": current_app.config["SELLER_NAME"],
            "trial_days": current_app.config["TRIAL_DAYS"],
            "mp_sandbox_mode": current_app.config["MP_SANDBOX_MODE"],
            "mp_public_key_configured": bool(current_app.config["MP_PUBLIC_KEY"]),
            "plans": list(PLANS.values()),
        }
    )


@content_bp.get("/plans")
def plans():
    return jsonify(
        {
            "site_name": current_app.config["SITE_NAME"],
            "seller_name": current_app.config["SELLER_NAME"],
            "trial_days": current_app.config["TRIAL_DAYS"],
            "plans": list(PLANS.values()),
        }
    )


@content_bp.get("/content")
def list_content():
    """Public catalog listing (metadata only; full content & PDFs require trial or active plan)."""
    content_type = request.args.get("type", "").strip().lower()
    query = ContentItem.query
    if content_type in ("ebook", "videoaula"):
        query = query.filter_by(content_type=content_type)
    items = query.order_by(ContentItem.is_featured.desc(), ContentItem.id.asc()).all()
    return jsonify(
        {
            "items": [serialize_preview(i) for i in items],
            "total": len(items),
            "seller_name": current_app.config["SELLER_NAME"],
        }
    )


@content_bp.get("/content/<int:item_id>")
@content_access_required
def get_content_detail(item_id: int):
    item = db.get_or_404(ContentItem, item_id)
    return jsonify(
        {
            "item": serialize_full(item),
            "access": g.access_info,
        }
    )


@content_bp.get("/content/<int:item_id>/download")
@content_access_required
def download_ebook(item_id: int):
    item = db.get_or_404(ContentItem, item_id)
    if item.content_type != "ebook" or not item.ebook_filename:
        return jsonify({"error": "Este item não possui arquivo PDF para download."}), 404

    ebooks_dir = current_app.config["EBOOKS_DIR"]
    filepath = os.path.join(ebooks_dir, item.ebook_filename)
    if not os.path.exists(filepath):
        return jsonify({"error": "Arquivo do ebook não encontrado no servidor."}), 404

    return send_from_directory(
        ebooks_dir,
        item.ebook_filename,
        as_attachment=True,
        download_name=f"InfoPowerNexus-{item.ebook_filename}",
    )
