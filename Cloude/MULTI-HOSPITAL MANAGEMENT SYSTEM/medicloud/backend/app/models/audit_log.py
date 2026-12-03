import json
from datetime import datetime

from app.extensions import db


class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    actor_user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    actor_email = db.Column(db.String(150), nullable=True)
    actor_role = db.Column(db.String(30), nullable=False, default="system", index=True)
    action = db.Column(db.String(120), nullable=False, index=True)
    target_type = db.Column(db.String(60), nullable=False, index=True)
    target_id = db.Column(db.String(80), nullable=True)
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="SET NULL"), nullable=True, index=True
    )
    ip_address = db.Column(db.String(64), nullable=True)
    metadata_json = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, index=True)

    def to_dict(self) -> dict:
        metadata = None
        if self.metadata_json:
            try:
                metadata = json.loads(self.metadata_json)
            except Exception:
                metadata = {"raw": self.metadata_json}
        return {
            "id": self.id,
            "actor_user_id": self.actor_user_id,
            "actor_email": self.actor_email,
            "actor_role": self.actor_role,
            "action": self.action,
            "target_type": self.target_type,
            "target_id": self.target_id,
            "hospital_id": self.hospital_id,
            "ip_address": self.ip_address,
            "metadata": metadata,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
