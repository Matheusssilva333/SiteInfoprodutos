from flask import Blueprint, current_app, g, jsonify, request
from ..access_control import calculate_trial_end, evaluate_user_access
from ..models import User, db, utcnow
from ..security import create_access_token, hash_password, jwt_required, verify_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def serialize_user(user: User) -> dict:
    access = evaluate_user_access(user)
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "trial_ends_at": user.trial_ends_at.isoformat() if user.trial_ends_at else None,
        "subscription_status": access["status"],
        "subscription_ends_at": user.subscription_ends_at.isoformat() if user.subscription_ends_at else None,
        "current_plan": user.current_plan,
        "access": access,
    }


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if len(name) < 2:
        return jsonify({"error": "Informe seu nome completo (mínimo 2 caracteres)."}), 400
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Informe um e-mail válido."}), 400
    if len(password) < 6:
        return jsonify({"error": "A senha deve ter pelo menos 6 caracteres."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Este e-mail já está cadastrado no Info Power Nexus."}), 409

    now = utcnow()
    trial_days = current_app.config["TRIAL_DAYS"]
    user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        created_at=now,
        trial_ends_at=calculate_trial_end(now, trial_days),
        subscription_status="trial",
    )
    db.session.add(user)
    db.session.commit()

    token = create_access_token(user)
    return (
        jsonify(
            {
                "message": f"Conta criada! Seus {trial_days} dias grátis começaram agora.",
                "token": token,
                "user": serialize_user(user),
                "seller_name": current_app.config["SELLER_NAME"],
                "site_name": current_app.config["SITE_NAME"],
            }
        ),
        201,
    )


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Informe e-mail e senha."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(password, user.password_hash):
        return jsonify({"error": "E-mail ou senha inválidos."}), 401

    # Sync persisted status with real-time calculation
    access = evaluate_user_access(user)
    if user.subscription_status != access["status"]:
        user.subscription_status = access["status"]
        db.session.commit()

    token = create_access_token(user)
    return jsonify(
        {
            "message": "Login realizado com sucesso.",
            "token": token,
            "user": serialize_user(user),
            "seller_name": current_app.config["SELLER_NAME"],
            "site_name": current_app.config["SITE_NAME"],
        }
    )


@auth_bp.get("/me")
@jwt_required
def me():
    user = g.current_user
    access = evaluate_user_access(user)
    if user.subscription_status != access["status"]:
        user.subscription_status = access["status"]
        db.session.commit()

    return jsonify(
        {
            "user": serialize_user(user),
            "seller_name": current_app.config["SELLER_NAME"],
            "site_name": current_app.config["SITE_NAME"],
        }
    )
