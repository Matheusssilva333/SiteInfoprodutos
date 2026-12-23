from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    trial_ends_at = db.Column(db.DateTime(timezone=True), nullable=False)
    subscription_status = db.Column(db.String(30), default="trial", nullable=False)  # trial | active | expired
    subscription_ends_at = db.Column(db.DateTime(timezone=True), nullable=True)
    current_plan = db.Column(db.String(30), nullable=True)
    role = db.Column(db.String(20), default="user", nullable=False)

    payments = db.relationship("Payment", backref="user", lazy=True, cascade="all, delete-orphan")


class ContentItem(db.Model):
    __tablename__ = "content_items"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(140), unique=True, nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    subtitle = db.Column(db.String(300), nullable=False)
    description = db.Column(db.Text, nullable=False)
    content_type = db.Column(db.String(20), nullable=False)  # ebook | videoaula
    category = db.Column(db.String(80), nullable=False)
    level = db.Column(db.String(40), nullable=False)  # Iniciante | Intermediário | Avançado
    author = db.Column(db.String(120), nullable=False, default="Matheus de Souza")
    cover_gradient = db.Column(db.String(120), nullable=False)
    duration_or_pages = db.Column(db.String(60), nullable=False)
    video_url = db.Column(db.String(400), nullable=True)
    ebook_filename = db.Column(db.String(200), nullable=True)
    chapters_json = db.Column(db.Text, nullable=False, default="[]")
    is_featured = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    plan_code = db.Column(db.String(30), nullable=False)
    plan_name = db.Column(db.String(120), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(10), default="BRL", nullable=False)
    status = db.Column(db.String(30), default="pending", nullable=False)  # pending | approved | rejected | cancelled
    provider = db.Column(db.String(40), default="mercadopago", nullable=False)
    seller_name = db.Column(db.String(120), default="Matheus de Souza", nullable=False)
    mp_preference_id = db.Column(db.String(120), nullable=True, index=True)
    mp_payment_id = db.Column(db.String(120), nullable=True, index=True)
    external_reference = db.Column(db.String(120), unique=True, nullable=False, index=True)
    init_point = db.Column(db.String(500), nullable=True)
    is_sandbox = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    approved_at = db.Column(db.DateTime(timezone=True), nullable=True)
    period_days = db.Column(db.Integer, default=30, nullable=False)
