from datetime import datetime

from app.extensions import db


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(160), nullable=False)
    message = db.Column(db.Text, nullable=False)
    notification_type = db.Column(db.String(50), nullable=False, default="general")
    recipient_role = db.Column(db.String(30), nullable=False, default="patient", index=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=True, index=True
    )
    related_appointment_id = db.Column(
        db.Integer, db.ForeignKey("appointments.id", ondelete="CASCADE"), nullable=True
    )
    related_emergency_id = db.Column(
        db.Integer, db.ForeignKey("emergency_requests.id", ondelete="CASCADE"), nullable=True
    )
    is_read = db.Column(db.Boolean, nullable=False, default=False, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    def to_dict(self) -> dict:
        diff = datetime.utcnow() - self.created_at
        seconds = max(0, diff.total_seconds())
        if seconds < 60:
            time_ago = "Just now"
        elif seconds < 3600:
            time_ago = f"{int(seconds // 60)}m ago"
        elif seconds < 86400:
            time_ago = f"{int(seconds // 3600)}h ago"
        else:
            time_ago = f"{int(seconds // 86400)}d ago"

        return {
            "id": self.id,
            "title": self.title,
            "message": self.message,
            "notification_type": self.notification_type,
            "recipient_role": self.recipient_role,
            "user_id": self.user_id,
            "hospital_id": self.hospital_id,
            "related_appointment_id": self.related_appointment_id,
            "related_emergency_id": self.related_emergency_id,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "time_ago": time_ago,
        }
