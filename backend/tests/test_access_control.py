from datetime import datetime, timedelta, timezone
from app.access_control import (
    apply_subscription_period,
    calculate_trial_end,
    evaluate_user_access,
)
from app.models import User


def _make_user(created_at: datetime, trial_days: int = 30, sub_end: datetime | None = None) -> User:
    return User(
        name="Aluno Teste",
        email="aluno@infopowernexus.com",
        password_hash="hashed",
        created_at=created_at,
        trial_ends_at=calculate_trial_end(created_at, trial_days),
        subscription_ends_at=sub_end,
        subscription_status="trial",
    )


def test_trial_day_zero_has_full_access():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    user = _make_user(start, trial_days=30)
    result = evaluate_user_access(user, now=start)
    assert result["has_access"] is True
    assert result["status"] == "trial"
    assert result["requires_payment"] is False
    assert result["trial_days_remaining"] == 30


def test_trial_day_29_still_active():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    user = _make_user(start, trial_days=30)
    now = start + timedelta(days=29, hours=12)
    result = evaluate_user_access(user, now=now)
    assert result["has_access"] is True
    assert result["status"] == "trial"
    assert result["trial_days_remaining"] == 1


def test_trial_exact_30_days_is_expired():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    user = _make_user(start, trial_days=30)
    now = start + timedelta(days=30)
    result = evaluate_user_access(user, now=now)
    assert result["has_access"] is False
    assert result["status"] == "expired"
    assert result["requires_payment"] is True
    assert result["trial_days_remaining"] == 0


def test_trial_day_31_requires_payment():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    user = _make_user(start, trial_days=30)
    now = start + timedelta(days=31)
    result = evaluate_user_access(user, now=now)
    assert result["has_access"] is False
    assert result["status"] == "expired"
    assert result["requires_payment"] is True
    assert "30 dias" in result["message"]


def test_active_subscription_overrides_expired_trial():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    now = start + timedelta(days=45)
    user = _make_user(start, trial_days=30)
    apply_subscription_period(user, "mensal", 30, now=now)

    result = evaluate_user_access(user, now=now)
    assert result["has_access"] is True
    assert result["status"] == "active"
    assert result["subscription_active"] is True
    assert result["requires_payment"] is False
    assert result["current_plan"] == "mensal"
    assert result["subscription_days_remaining"] == 30


def test_subscription_renewal_stacks_on_future_end():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    user = _make_user(start, trial_days=30)
    first_end = apply_subscription_period(user, "mensal", 30, now=start)
    second_end = apply_subscription_period(user, "trimestral", 90, now=start + timedelta(days=5))
    assert second_end == first_end + timedelta(days=90)
    assert user.current_plan == "trimestral"


def test_expired_subscription_blocks_access_again():
    start = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    sub_end = start + timedelta(days=60)
    user = _make_user(start, trial_days=30, sub_end=sub_end)
    result = evaluate_user_access(user, now=sub_end + timedelta(seconds=1))
    assert result["has_access"] is False
    assert result["status"] == "expired"
    assert result["requires_payment"] is True
