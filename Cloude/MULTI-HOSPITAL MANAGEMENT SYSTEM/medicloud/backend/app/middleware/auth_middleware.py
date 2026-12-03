from functools import wraps

from flask import g, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.models import Doctor, Hospital, HospitalAdmin, Patient, PlatformSetting, User
from app.utils.security import ROLE_DOCTOR, ROLE_HOSPITAL_ADMIN, ROLE_PATIENT, ROLE_SUPER_ADMIN


def _is_maintenance_mode() -> bool:
    setting = PlatformSetting.query.filter_by(setting_key="maintenance_mode").first()
    return bool(setting and str(setting.setting_value).strip().lower() in ("true", "1", "yes", "on"))


def role_required(*allowed_roles: str, require_active_hospital: bool = True):
    """Verify JWT, active user account, role membership, and hospital scope."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            identity = get_jwt_identity()
            try:
                user_id = int(identity)
            except (TypeError, ValueError):
                return jsonify({"success": False, "message": "Invalid token identity."}), 401

            user = User.query.get(user_id)
            if not user:
                return jsonify({"success": False, "message": "User account not found."}), 401
            if user.status != "active":
                return (
                    jsonify(
                        {
                            "success": False,
                            "message": f"Account is {user.status}. Please contact support.",
                        }
                    ),
                    403,
                )
            if allowed_roles and user.role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "success": False,
                            "message": "Access denied for your role.",
                        }
                    ),
                    403,
                )

            if user.role != ROLE_SUPER_ADMIN and _is_maintenance_mode():
                return (
                    jsonify(
                        {
                            "success": False,
                            "message": "MediCloud is currently in scheduled maintenance mode.",
                        }
                    ),
                    503,
                )

            g.current_user = user
            g.current_hospital_id = None
            g.hospital_admin = None
            g.doctor = None
            g.patient = None

            if user.role == ROLE_HOSPITAL_ADMIN:
                admin_profile = HospitalAdmin.query.filter_by(user_id=user.id).first()
                if not admin_profile or admin_profile.status != "active":
                    return (
                        jsonify(
                            {
                                "success": False,
                                "message": "Hospital administrator assignment is inactive or missing.",
                            }
                        ),
                        403,
                    )
                hospital = Hospital.query.get(admin_profile.hospital_id)
                if not hospital or hospital.is_deleted:
                    return jsonify({"success": False, "message": "Assigned hospital not found."}), 403
                if require_active_hospital and hospital.status != "active":
                    return (
                        jsonify(
                            {
                                "success": False,
                                "message": f"Hospital access unavailable while hospital status is '{hospital.status}'.",
                            }
                        ),
                        403,
                    )
                g.hospital_admin = admin_profile
                g.current_hospital_id = hospital.id

            elif user.role == ROLE_DOCTOR:
                doctor_profile = Doctor.query.filter_by(user_id=user.id).first()
                if not doctor_profile or doctor_profile.status != "active":
                    return (
                        jsonify(
                            {
                                "success": False,
                                "message": "Doctor profile is inactive or missing.",
                            }
                        ),
                        403,
                    )
                hospital = Hospital.query.get(doctor_profile.hospital_id)
                if not hospital or hospital.is_deleted:
                    return jsonify({"success": False, "message": "Assigned hospital not found."}), 403
                if require_active_hospital and hospital.status != "active":
                    return (
                        jsonify(
                            {
                                "success": False,
                                "message": f"Hospital services unavailable while hospital status is '{hospital.status}'.",
                            }
                        ),
                        403,
                    )
                g.doctor = doctor_profile
                g.current_hospital_id = hospital.id

            elif user.role == ROLE_PATIENT:
                patient_profile = Patient.query.filter_by(user_id=user.id).first()
                if not patient_profile or patient_profile.status != "active":
                    return (
                        jsonify(
                            {
                                "success": False,
                                "message": "Patient profile is suspended or inactive.",
                            }
                        ),
                        403,
                    )
                g.patient = patient_profile
                g.current_hospital_id = patient_profile.primary_hospital_id

            return fn(*args, **kwargs)

        return wrapper

    return decorator


def super_admin_required(fn):
    return role_required(ROLE_SUPER_ADMIN, require_active_hospital=False)(fn)


def hospital_admin_required(fn):
    return role_required(ROLE_HOSPITAL_ADMIN, require_active_hospital=True)(fn)


def doctor_required(fn):
    return role_required(ROLE_DOCTOR, require_active_hospital=True)(fn)


def patient_required(fn):
    return role_required(ROLE_PATIENT, require_active_hospital=False)(fn)


def enforce_hospital_scope(target_hospital_id: int | None):
    """Abort with 403 if a hospital-scoped user attempts to access another hospital."""
    if g.current_user.role == ROLE_SUPER_ADMIN:
        return None
    if target_hospital_id is None or int(target_hospital_id) != int(g.current_hospital_id):
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Cross-hospital access is forbidden.",
                }
            ),
            403,
        )
    return None
