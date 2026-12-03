import os

from app.extensions import db
from app.models import PlatformSetting, User


DEFAULT_PLATFORM_SETTINGS = [
    ("allow_hospital_self_registration", "true", "registration", "Allow hospitals to submit registration applications"),
    ("allow_patient_self_registration", "true", "registration", "Allow patients to self-register with OTP verification"),
    ("require_email_otp", "true", "security", "Require 6-digit email OTP verification on signup"),
    ("maintenance_mode", "false", "system", "Put platform into maintenance mode for non-Super-Admin users"),
    ("platform_announcement", "MediCloud Multi-Hospital Emergency & Care Network is operational 24/7.", "announcement", "Global banner message"),
    ("email_notifications_enabled", "true", "notifications", "Enable transactional SMTP Lambda emails"),
    ("password_min_length", "8", "security", "Minimum password length policy"),
]


def ensure_default_platform_settings() -> None:
    for key, val, cat, desc in DEFAULT_PLATFORM_SETTINGS:
        if not PlatformSetting.query.filter_by(setting_key=key).first():
            db.session.add(
                PlatformSetting(
                    setting_key=key,
                    setting_value=val,
                    category=cat,
                    description=desc,
                )
            )
    db.session.commit()


def bootstrap_super_admin_from_env() -> User | None:
    """Create initial Super Admin only when explicitly configured via env vars."""
    email = os.getenv("INITIAL_SUPER_ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("INITIAL_SUPER_ADMIN_PASSWORD", "").strip()
    mobile = os.getenv("INITIAL_SUPER_ADMIN_MOBILE", "+910000000001").strip()
    full_name = os.getenv("INITIAL_SUPER_ADMIN_NAME", "MediCloud Super Admin").strip()
    if not email or not password:
        return None
    existing = User.query.filter_by(email=email).first()
    if existing:
        return existing
    user = User(
        full_name=full_name,
        email=email,
        mobile=mobile,
        role="super_admin",
        status="active",
        is_verified=True,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    return user
