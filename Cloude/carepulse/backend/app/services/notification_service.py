import logging
from app import db
from app.models.notification import Notification

logger = logging.getLogger(__name__)

def create_admin_notification(title, message, notification_type='booking', appointment_id=None):
    """
    Creates an admin-targeted notification record in MySQL.
    """
    try:
        notif = Notification(
            title=title,
            message=message,
            notification_type=notification_type,
            related_appointment_id=appointment_id,
            recipient_role='admin',
            is_read=False
        )
        db.session.add(notif)
        db.session.commit()
        logger.info(f"[NOTIFICATION] Admin notification created (ID: {notif.id}): {title}")
        return notif
    except Exception as e:
        db.session.rollback()
        logger.error(f"[NOTIFICATION ERROR] Failed to create admin notification: {str(e)}")
        return None


def create_user_notification(user_id, title, message, notification_type='status_update', appointment_id=None):
    """
    Creates a user-targeted notification record in MySQL.
    """
    try:
        notif = Notification(
            title=title,
            message=message,
            notification_type=notification_type,
            related_appointment_id=appointment_id,
            recipient_role='user',
            user_id=user_id,
            is_read=False
        )
        db.session.add(notif)
        db.session.commit()
        logger.info(f"[NOTIFICATION] User notification created (User: {user_id}, ID: {notif.id}): {title}")
        return notif
    except Exception as e:
        db.session.rollback()
        logger.error(f"[NOTIFICATION ERROR] Failed to create user notification: {str(e)}")
        return None
