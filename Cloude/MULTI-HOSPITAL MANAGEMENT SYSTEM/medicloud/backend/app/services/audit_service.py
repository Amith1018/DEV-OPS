import json
from flask import request

from app.extensions import db
from app.models import AuditLog

FORBIDDEN_METADATA_KEYS = {
    "password",
    "password_hash",
    "otp",
    "otp_code",
    "otp_hash",
    "reset_token",
    "token",
    "token_hash",
    "secret",
    "mail_password",
}


def _sanitize_metadata(metadata: dict | None) -> str | None:
    if not metadata:
        return None
    sanitized = {}
    for key, val in metadata.items():
        if str(key).lower() in FORBIDDEN_METADATA_KEYS:
            continue
        sanitized[key] = val
    return json.dumps(sanitized, default=str)


def record_audit(
    action: str,
    target_type: str,
    target_id=None,
    actor_user=None,
    actor_role: str | None = None,
    hospital_id: int | None = None,
    metadata: dict | None = None,
    commit: bool = False,
) -> AuditLog:
    ip_address = None
    try:
        forwarded = request.headers.get("X-Forwarded-For", "")
        ip_address = (forwarded.split(",")[0].strip() if forwarded else request.remote_addr) or None
    except RuntimeError:
        ip_address = None

    entry = AuditLog(
        actor_user_id=actor_user.id if actor_user else None,
        actor_email=actor_user.email if actor_user else None,
        actor_role=actor_role or (actor_user.role if actor_user else "system"),
        action=action,
        target_type=target_type,
        target_id=str(target_id) if target_id is not None else None,
        hospital_id=hospital_id,
        ip_address=ip_address,
        metadata_json=_sanitize_metadata(metadata),
    )
    db.session.add(entry)
    if commit:
        db.session.commit()
    return entry
