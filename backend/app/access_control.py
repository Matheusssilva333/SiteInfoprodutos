import math
from datetime import datetime, timedelta, timezone
from .models import User, ensure_utc, utcnow


def calculate_trial_end(start_at: datetime, trial_days: int = 30) -> datetime:
    base = ensure_utc(start_at)
    return base + timedelta(days=trial_days)


def evaluate_user_access(user: User, now: datetime | None = None) -> dict:
    """
    Single source of truth for the 30-day free trial and paid subscription gate.

    Rules:
    1. If subscription_ends_at is in the future -> access granted ('active').
    2. Else if trial_ends_at is in the future -> access granted ('trial').
    3. Else -> access denied ('expired'), payment required (HTTP 402 on protected content).
    """
    current = ensure_utc(now) or utcnow()
    trial_ends = ensure_utc(user.trial_ends_at)
    sub_ends = ensure_utc(user.subscription_ends_at)

    # Check active paid subscription first
    if sub_ends and sub_ends > current:
        remaining_seconds = (sub_ends - current).total_seconds()
        days_remaining = max(1, math.ceil(remaining_seconds / 86400))
        return {
            "has_access": True,
            "status": "active",
            "requires_payment": False,
            "trial_active": False,
            "trial_ends_at": trial_ends.isoformat() if trial_ends else None,
            "trial_days_remaining": 0,
            "subscription_active": True,
            "subscription_ends_at": sub_ends.isoformat(),
            "subscription_days_remaining": days_remaining,
            "current_plan": user.current_plan,
            "message": f"Assinatura ativa ({days_remaining} dias restantes).",
        }

    # Check 30-day free trial window
    if trial_ends and trial_ends > current:
        remaining_seconds = (trial_ends - current).total_seconds()
        days_remaining = max(1, math.ceil(remaining_seconds / 86400))
        hours_remaining = max(1, math.ceil(remaining_seconds / 3600))
        return {
            "has_access": True,
            "status": "trial",
            "requires_payment": False,
            "trial_active": True,
            "trial_ends_at": trial_ends.isoformat(),
            "trial_days_remaining": days_remaining,
            "trial_hours_remaining": hours_remaining,
            "subscription_active": False,
            "subscription_ends_at": sub_ends.isoformat() if sub_ends else None,
            "subscription_days_remaining": 0,
            "current_plan": None,
            "message": f"Período gratuito ativo: restam {days_remaining} dia(s).",
        }

    # Expired: payment required
    return {
        "has_access": False,
        "status": "expired",
        "requires_payment": True,
        "trial_active": False,
        "trial_ends_at": trial_ends.isoformat() if trial_ends else None,
        "trial_days_remaining": 0,
        "subscription_active": False,
        "subscription_ends_at": sub_ends.isoformat() if sub_ends else None,
        "subscription_days_remaining": 0,
        "current_plan": user.current_plan,
        "message": (
            "Seu período gratuito de 30 dias encerrou. "
            "Assine um plano via Mercado Pago para continuar acessando os ebooks e videoaulas do Info Power Nexus."
        ),
    }


def apply_subscription_period(user: User, plan_code: str, period_days: int, now: datetime | None = None) -> datetime:
    """Extends subscription starting from max(now, current subscription_ends_at)."""
    current = ensure_utc(now) or utcnow()
    existing_end = ensure_utc(user.subscription_ends_at)
    base = existing_end if (existing_end and existing_end > current) else current
    new_end = base + timedelta(days=period_days)
    user.subscription_status = "active"
    user.subscription_ends_at = new_end
    user.current_plan = plan_code
    return new_end
