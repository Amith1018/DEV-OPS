from flask import Blueprint, g, jsonify

from app.middleware.auth_middleware import role_required
from app.services.analytics_service import (
    get_doctor_dashboard_metrics,
    get_hospital_dashboard_metrics,
    get_superadmin_analytics,
)
from app.utils import ROLE_DOCTOR, ROLE_HOSPITAL_ADMIN, ROLE_SUPER_ADMIN

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("/overview", methods=["GET"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR)
def analytics_overview():
    if g.current_user.role == ROLE_SUPER_ADMIN:
        return jsonify({"success": True, "scope": "platform", **get_superadmin_analytics()}), 200
    if g.current_user.role == ROLE_HOSPITAL_ADMIN:
        return (
            jsonify(
                {
                    "success": True,
                    "scope": "hospital",
                    **get_hospital_dashboard_metrics(g.current_hospital_id),
                }
            ),
            200,
        )
    return jsonify({"success": True, "scope": "doctor", **get_doctor_dashboard_metrics(g.doctor.id)}), 200
