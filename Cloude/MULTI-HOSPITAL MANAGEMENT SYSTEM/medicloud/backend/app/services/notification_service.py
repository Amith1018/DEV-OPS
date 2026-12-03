from app.extensions import db
from app.models import Notification


def create_notification(
    title: str,
    message: str,
    notification_type: str = "general",
    recipient_role: str = "patient",
    user_id: int | None = None,
    hospital_id: int | None = None,
    related_appointment_id: int | None = None,
    related_emergency_id: int | None = None,
    commit: bool = False,
) -> Notification:
    notif = Notification(
        title=title[:160],
        message=message,
        notification_type=notification_type,
        recipient_role=recipient_role,
        user_id=user_id,
        hospital_id=hospital_id,
        related_appointment_id=related_appointment_id,
        related_emergency_id=related_emergency_id,
    )
    db.session.add(notif)
    if commit:
        db.session.commit()
    return notif
