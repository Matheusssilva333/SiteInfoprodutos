from functools import wraps
from datetime import datetime, timezone
import jwt
from flask import current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from .models import User, db
from .access_control import evaluate_user_access


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256")


def verify_password(password: str, password_hash: str) -> bool:
    return check_password_hash(password_hash, password)


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "name": user.name,
        "iat": int(now.timestamp()),
        "exp": int((now + current_app.config["JWT_LIFETIME"]).timestamp()),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])


def _extract_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    # Allow token query param strictly for browser-initiated file downloads
    if request.args.get("token"):
        return request.args.get("token", "").strip()
    return None


def jwt_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_token()
        if not token:
            return jsonify({"error": "Autenticação obrigatória.", "code": "AUTH_REQUIRED"}), 401
        try:
            payload = decode_access_token(token)
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Sessão expirada. Faça login novamente.", "code": "TOKEN_EXPIRED"}), 401
        except (jwt.InvalidTokenError, KeyError, ValueError):
            return jsonify({"error": "Token inválido.", "code": "INVALID_TOKEN"}), 401

        user = db.session.get(User, user_id)
        if not user:
            return jsonify({"error": "Usuário não encontrado.", "code": "USER_NOT_FOUND"}), 401
        db.session.refresh(user)

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def content_access_required(fn):
    """Enforces BOTH valid authentication AND active 30-day trial or paid subscription."""
    @wraps(fn)
    @jwt_required
    def wrapper(*args, **kwargs):
        access = evaluate_user_access(g.current_user)
        g.access_info = access
        if not access["has_access"]:
            return (
                jsonify(
                    {
                        "error": access["message"],
                        "code": "PAYMENT_REQUIRED",
                        "access": access,
                        "checkout_url": "/checkout",
                        "seller_name": current_app.config["SELLER_NAME"],
                        "site_name": current_app.config["SITE_NAME"],
                    }
                ),
                402,
            )
        return fn(*args, **kwargs)

    return wrapper
