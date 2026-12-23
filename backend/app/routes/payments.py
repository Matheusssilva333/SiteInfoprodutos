import uuid
from flask import Blueprint, current_app, g, jsonify, request
from ..access_control import apply_subscription_period, evaluate_user_access
from ..config import PLANS
from ..mercadopago_svc import (
    create_checkout_preference,
    fetch_payment_details,
    verify_webhook_signature,
)
from ..models import Payment, User, db, utcnow
from ..security import jwt_required

payments_bp = Blueprint("payments", __name__, url_prefix="/api/payments")


def serialize_payment(p: Payment) -> dict:
    return {
        "id": p.id,
        "plan_code": p.plan_code,
        "plan_name": p.plan_name,
        "amount": p.amount,
        "currency": p.currency,
        "status": p.status,
        "provider": p.provider,
        "seller_name": p.seller_name,
        "mp_preference_id": p.mp_preference_id,
        "mp_payment_id": p.mp_payment_id,
        "external_reference": p.external_reference,
        "init_point": p.init_point,
        "is_sandbox": p.is_sandbox,
        "period_days": p.period_days,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "approved_at": p.approved_at.isoformat() if p.approved_at else None,
    }


def _approve_payment(payment: Payment, mp_payment_id: str | None = None) -> None:
    if payment.status == "approved":
        return
    now = utcnow()
    payment.status = "approved"
    payment.approved_at = now
    if mp_payment_id:
        payment.mp_payment_id = str(mp_payment_id)

    user = db.session.get(User, payment.user_id)
    if user:
        apply_subscription_period(user, payment.plan_code, payment.period_days, now=now)
    db.session.commit()


@payments_bp.post("/create-preference")
@jwt_required
def create_preference():
    data = request.get_json(silent=True) or {}
    plan_code = (data.get("plan_code") or "").strip().lower()
    if plan_code not in PLANS:
        return jsonify({"error": "Plano inválido. Escolha mensal, trimestral ou anual."}), 400

    plan = PLANS[plan_code]
    user = g.current_user
    external_reference = f"IPN-{user.id}-{plan_code.upper()}-{uuid.uuid4().hex[:10].upper()}"

    try:
        pref = create_checkout_preference(
            external_reference=external_reference,
            plan=plan,
            user_name=user.name,
            user_email=user.email,
            user_id=user.id,
        )
    except Exception as exc:
        return (
            jsonify(
                {
                    "error": f"Falha ao criar preferência no Mercado Pago: {str(exc)}",
                    "code": "MERCADOPAGO_ERROR",
                }
            ),
            502,
        )

    payment = Payment(
        user_id=user.id,
        plan_code=plan["code"],
        plan_name=plan["name"],
        amount=plan["price"],
        currency="BRL",
        status="pending",
        provider="mercadopago",
        seller_name=current_app.config["SELLER_NAME"],
        mp_preference_id=pref["preference_id"],
        external_reference=external_reference,
        init_point=pref["init_point"],
        is_sandbox=pref["is_sandbox"],
        period_days=plan["duration_days"],
    )
    db.session.add(payment)
    db.session.commit()

    return (
        jsonify(
            {
                "payment": serialize_payment(payment),
                "preference_id": pref["preference_id"],
                "init_point": pref["init_point"],
                "sandbox_init_point": pref["sandbox_init_point"],
                "is_sandbox": pref["is_sandbox"],
                "mode": pref["mode"],
                "seller_name": current_app.config["SELLER_NAME"],
                "site_name": current_app.config["SITE_NAME"],
            }
        ),
        201,
    )


@payments_bp.post("/webhook")
def mercadopago_webhook():
    """
    Official Mercado Pago IPN / Webhook receiver.
    Handles payment notifications securely and activates user subscription on 'approved'.
    """
    payload = request.get_json(silent=True) or {}
    topic = request.args.get("topic") or payload.get("type") or payload.get("action", "")
    data_obj = payload.get("data") or {}
    data_id = request.args.get("data.id") or request.args.get("id") or data_obj.get("id")

    x_signature = request.headers.get("x-signature")
    x_request_id = request.headers.get("x-request-id")

    if not verify_webhook_signature(x_signature, x_request_id, str(data_id) if data_id else None):
        return jsonify({"error": "Assinatura do webhook inválida."}), 403

    # Only act on payment notifications
    if "payment" not in str(topic).lower() and not data_id:
        return jsonify({"received": True, "ignored": True}), 200

    mp_payment_id = str(data_id) if data_id else None
    external_ref = payload.get("external_reference")
    status = payload.get("status")

    # In live mode with MP_ACCESS_TOKEN, always query Mercado Pago API as source of truth
    if current_app.config["MP_ACCESS_TOKEN"] and mp_payment_id:
        try:
            mp_data = fetch_payment_details(mp_payment_id)
            external_ref = mp_data.get("external_reference")
            status = mp_data.get("status")
        except Exception as exc:
            return jsonify({"error": f"Erro ao consultar Mercado Pago: {str(exc)}"}), 502

    if not external_ref:
        return jsonify({"received": True, "warning": "external_reference ausente"}), 200

    payment = Payment.query.filter_by(external_reference=external_ref).first()
    if not payment:
        return jsonify({"received": True, "warning": "pagamento não encontrado"}), 200

    if status == "approved":
        _approve_payment(payment, mp_payment_id=mp_payment_id)
    elif status in ("rejected", "cancelled"):
        payment.status = status
        if mp_payment_id:
            payment.mp_payment_id = mp_payment_id
        db.session.commit()

    return jsonify({"received": True, "payment_status": payment.status}), 200


@payments_bp.post("/simulate-approval")
@jwt_required
def simulate_approval():
    """
    Approves a pending sandbox payment owned by the authenticated user.
    Disabled automatically when MP_SANDBOX_MODE is false (production live token).
    """
    if not current_app.config["MP_SANDBOX_MODE"]:
        return (
            jsonify({"error": "Simulação desativada em produção."}),
            403,
        )

    data = request.get_json(silent=True) or {}
    external_reference = (data.get("external_reference") or "").strip()
    if not external_reference:
        return jsonify({"error": "external_reference é obrigatório."}), 400

    payment = Payment.query.filter_by(
        external_reference=external_reference,
        user_id=g.current_user.id,
    ).first()
    if not payment:
        return jsonify({"error": "Pagamento não encontrado para este usuário."}), 404

    mp_id = f"MP-SIM-{uuid.uuid4().hex[:10].upper()}"
    _approve_payment(payment, mp_payment_id=mp_id)
    db.session.refresh(g.current_user)
    return jsonify(
        {
            "message": "Pagamento aprovado (modo sandbox) e assinatura ativada!",
            "payment": serialize_payment(payment),
            "access": evaluate_user_access(g.current_user),
        }
    )


@payments_bp.get("/status/<string:external_reference>")
@jwt_required
def payment_status(external_reference: str):
    payment = Payment.query.filter_by(
        external_reference=external_reference,
        user_id=g.current_user.id,
    ).first()
    if not payment:
        return jsonify({"error": "Pagamento não encontrado."}), 404
    return jsonify(
        {
            "payment": serialize_payment(payment),
            "access": evaluate_user_access(g.current_user),
        }
    )


@payments_bp.get("/history")
@jwt_required
def payment_history():
    payments = (
        Payment.query.filter_by(user_id=g.current_user.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return jsonify(
        {
            "payments": [serialize_payment(p) for p in payments],
            "total": len(payments),
            "seller_name": current_app.config["SELLER_NAME"],
        }
    )
