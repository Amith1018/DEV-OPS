from flask import Blueprint, g, jsonify

from app.extensions import db
from app.middleware.auth_middleware import role_required
from app.models import Notification
from app.utils import ROLE_DOCTOR, ROLE_HOSPITAL_ADMIN, ROLE_PATIENT, ROLE_SUPER_ADMIN, paginate_query

notifications_bp = Blueprint("notifications", __name__)


def _scoped_notifications_query():
    user = g.current_user
    if user.role == ROLE_SUPER_ADMIN:
        return Notification.query.filter(
            db.or_(Notification.user_id == user.id, Notification.recipient_role == ROLE_SUPER_ADMIN)
        )
    if user.role == ROLE_HOSPITAL_ADMIN:
        return Notification.query.filter(
            db.or_(
                Notification.user_id == user.id,
                db.and_(
                    Notification.recipient_role == ROLE_HOSPITAL_ADMIN,
                    Notification.hospital_id == g.current_hospital_id,
                ),
            )
        )
    return Notification.query.filter(Notification.user_id == user.id)


@notifications_bp.route("", methods=["GET"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_PATIENT, require_active_hospital=False)
def list_notifications():
    query = _scoped_notifications_query().order_by(Notification.created_at.desc())
    result = paginate_query(query, lambda n: n.to_dict(), default_per_page=15)
    unread_count = _scoped_notifications_query().filter(Notification.is_read.is_(False)).count()
    return jsonify({"success": True, "unread_count": unread_count, **result}), 200


@notifications_bp.route("/<int:notif_id>/read", methods=["PATCH"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_PATIENT, require_active_hospital=False)
def mark_read(notif_id: int):
    notif = _scoped_notifications_query().filter(Notification.id == notif_id).first()
    if not notif:
        return jsonify({"success": False, "message": "Notification not found."}), 404
    notif.is_read = True
    db.session.commit()
    return jsonify({"success": True, "notification": notif.to_dict()}), 200


@notifications_bp.route("/read-all", methods=["PATCH"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_PATIENT, require_active_hospital=False)
def mark_all_read():
    items = _scoped_notifications_query().filter(Notification.is_read.is_(False)).all()
    for item in items:
        item.is_read = True
    db.session.commit()
    return jsonify({"success": True, "updated": len(items)}), 200
