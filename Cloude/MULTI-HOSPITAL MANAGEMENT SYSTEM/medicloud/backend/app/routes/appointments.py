from flask import Blueprint, g, jsonify

from app.middleware.auth_middleware import role_required
from app.models import Appointment
from app.utils import ROLE_DOCTOR, ROLE_HOSPITAL_ADMIN, ROLE_PATIENT, ROLE_SUPER_ADMIN

appointments_bp = Blueprint("appointments", __name__)


@appointments_bp.route("/<int:appointment_id>", methods=["GET"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_PATIENT)
def get_appointment_detail(appointment_id: int):
    apt = Appointment.query.get(appointment_id)
    if not apt:
        return jsonify({"success": False, "message": "Appointment not found."}), 404

    role = g.current_user.role
    if role == ROLE_HOSPITAL_ADMIN and apt.hospital_id != g.current_hospital_id:
        return jsonify({"success": False, "message": "Cross-hospital access is forbidden."}), 403
    if role == ROLE_DOCTOR and (apt.doctor_id != g.doctor.id or apt.hospital_id != g.current_hospital_id):
        return jsonify({"success": False, "message": "Unauthorized appointment access."}), 403
    if role == ROLE_PATIENT and apt.patient_id != g.patient.id:
        return jsonify({"success": False, "message": "Unauthorized appointment access."}), 403

    include_clinical = role in (ROLE_DOCTOR, ROLE_PATIENT, ROLE_HOSPITAL_ADMIN)
    return jsonify({"success": True, "appointment": apt.to_dict(include_clinical=include_clinical)}), 200
