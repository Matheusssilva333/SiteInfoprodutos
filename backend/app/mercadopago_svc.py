import hashlib
import hmac
import uuid
import requests
from flask import current_app


MP_API_BASE = "https://api.mercadopago.com"


def build_preference_payload(
    *,
    external_reference: str,
    plan: dict,
    user_name: str,
    user_email: str,
    user_id: int,
    frontend_url: str,
    backend_url: str,
    seller_name: str,
    site_name: str,
) -> dict:
    """Builds a compliant Mercado Pago Checkout Pro preference payload."""
    name_parts = (user_name or "Cliente Nexus").strip().split()
    first_name = name_parts[0]
    last_name = " ".join(name_parts[1:]) if len(name_parts) > 1 else "Usuario"

    return {
        "items": [
            {
                "id": plan["code"],
                "title": f"{site_name} - {plan['name']}",
                "description": f"Assinatura {plan['name']} - Ebooks e Videoaulas por {seller_name}",
                "category_id": "learnings",
                "quantity": 1,
                "currency_id": "BRL",
                "unit_price": round(float(plan["price"]), 2),
            }
        ],
        "payer": {
            "name": first_name,
            "surname": last_name,
            "email": user_email,
        },
        "external_reference": external_reference,
        "statement_descriptor": "INFO POWER NEXUS",
        "binary_mode": True,
        "back_urls": {
            "success": f"{frontend_url}/pagamento/retorno?status=approved&ref={external_reference}",
            "failure": f"{frontend_url}/pagamento/retorno?status=failure&ref={external_reference}",
            "pending": f"{frontend_url}/pagamento/retorno?status=pending&ref={external_reference}",
        },
        "auto_return": "approved",
        "notification_url": f"{backend_url}/api/payments/webhook",
        "metadata": {
            "site_name": site_name,
            "seller_name": seller_name,
            "plan_code": plan["code"],
            "user_id": user_id,
            "external_reference": external_reference,
        },
    }


def create_checkout_preference(
    *,
    external_reference: str,
    plan: dict,
    user_name: str,
    user_email: str,
    user_id: int,
) -> dict:
    """
    Creates a Mercado Pago Checkout Pro preference.
    If MP_ACCESS_TOKEN is configured, calls the official Mercado Pago REST API.
    Otherwise (local dev / automated E2E), returns a transparent sandbox simulation preference.
    """
    token = current_app.config["MP_ACCESS_TOKEN"]
    frontend_url = current_app.config["FRONTEND_URL"]
    backend_url = current_app.config["BACKEND_URL"]
    seller_name = current_app.config["SELLER_NAME"]
    site_name = current_app.config["SITE_NAME"]

    payload = build_preference_payload(
        external_reference=external_reference,
        plan=plan,
        user_name=user_name,
        user_email=user_email,
        user_id=user_id,
        frontend_url=frontend_url,
        backend_url=backend_url,
        seller_name=seller_name,
        site_name=site_name,
    )

    if token:
        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "X-Idempotency-Key": external_reference,
        }
        response = requests.post(
            f"{MP_API_BASE}/checkout/preferences",
            json=payload,
            headers=headers,
            timeout=15,
        )
        response.raise_for_status()
        data = response.json()
        return {
            "preference_id": data["id"],
            "init_point": data.get("init_point") or data.get("sandbox_init_point"),
            "sandbox_init_point": data.get("sandbox_init_point"),
            "is_sandbox": bool(token.startswith("TEST-")),
            "mode": "mercadopago_api",
            "payload": payload,
        }

    if not current_app.config["MP_SANDBOX_MODE"]:
        raise RuntimeError("MP_ACCESS_TOKEN não configurado e modo sandbox desativado.")

    fake_pref_id = f"MP-SANDBOX-{uuid.uuid4().hex[:12].upper()}"
    return {
        "preference_id": fake_pref_id,
        "init_point": f"{frontend_url}/pagamento/retorno?status=sandbox&ref={external_reference}&pref={fake_pref_id}",
        "sandbox_init_point": f"{frontend_url}/pagamento/retorno?status=sandbox&ref={external_reference}&pref={fake_pref_id}",
        "is_sandbox": True,
        "mode": "sandbox_simulation",
        "payload": payload,
    }


def fetch_payment_details(mp_payment_id: str) -> dict:
    """Fetches payment status from the official Mercado Pago API."""
    token = current_app.config["MP_ACCESS_TOKEN"]
    if not token:
        raise RuntimeError("MP_ACCESS_TOKEN não configurado para consultar pagamento.")
    headers = {"Authorization": f"Bearer {token}"}
    response = requests.get(
        f"{MP_API_BASE}/v1/payments/{mp_payment_id}",
        headers=headers,
        timeout=15,
    )
    response.raise_for_status()
    return response.json()


def verify_webhook_signature(x_signature: str | None, x_request_id: str | None, data_id: str | None) -> bool:
    """
    Validates Mercado Pago x-signature header when MP_WEBHOOK_SECRET is configured.
    If no secret is set (dev/sandbox), returns True.
    """
    secret = current_app.config.get("MP_WEBHOOK_SECRET", "")
    if not secret:
        return True
    if not x_signature or not data_id:
        return False

    parts = {}
    for item in x_signature.split(","):
        if "=" in item:
            k, v = item.split("=", 1)
            parts[k.strip()] = v.strip()

    ts = parts.get("ts")
    v1 = parts.get("v1")
    if not ts or not v1:
        return False

    manifest = f"id:{data_id};request-id:{x_request_id or ''};ts:{ts};"
    computed = hmac.new(secret.encode("utf-8"), manifest.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(computed, v1)
