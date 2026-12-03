from flask import Blueprint, g, jsonify

from app.middleware.auth_middleware import role_required
from app.models import AuditLog
from app.utils import ROLE_HOSPITAL_ADMIN, ROLE_SUPER_ADMIN, paginate_query

audit_logs_bp = Blueprint("audit_logs", __name__)


@audit_logs_bp.route("", methods=["GET"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN)
def list_audit_logs():
    query = AuditLog.query
    if g.current_user.role == ROLE_HOSPITAL_ADMIN:
        query = query.filter_by(hospital_id=g.current_hospital_id)
    query = query.order_by(AuditLog.created_at.desc())
    result = paginate_query(query, lambda l: l.to_dict(), default_per_page=25)
    return jsonify({"success": True, **result}), 200
