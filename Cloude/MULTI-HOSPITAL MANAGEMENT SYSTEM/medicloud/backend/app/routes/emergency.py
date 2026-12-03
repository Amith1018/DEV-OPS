from flask import Blueprint, g, jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.middleware.auth_middleware import enforce_hospital_scope, role_required
from app.models import BedAvailability, BedCategory, Doctor, EmergencyRequest, Hospital, User
from app.services.emergency_service import create_emergency_request, update_emergency_status
from app.utils import (
    ROLE_DOCTOR,
    ROLE_HOSPITAL_ADMIN,
    ROLE_PATIENT,
    ROLE_SUPER_ADMIN,
    clean_str,
    is_valid_mobile,
    paginate_query,
)

emergency_bp = Blueprint("emergency", __name__)


def _optional_authenticated_user() -> User | None:
    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        return User.query.get(int(identity)) if identity else None
    except Exception:
        return None


@emergency_bp.route("/hospitals", methods=["GET"])
def network_hospital_availability():
    """MediCloud Emergency Network live bed, ICU, and doctor availability comparison."""
    query = Hospital.query.filter_by(status="active", is_deleted=False, emergency_capable=True)
    city = clean_str(request.args.get("city"), 100)
    search = clean_str(request.args.get("search"), 150)
    if city:
        query = query.filter(Hospital.city.ilike(f"%{city}%"))
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Hospital.name.ilike(like), Hospital.city.ilike(like)))

    hospitals = query.order_by(Hospital.name.asc()).all()
    items = []
    for h in hospitals:
        beds = BedAvailability.query.filter_by(hospital_id=h.id).all()
        icu_available = 0
        icu_total = 0
        general_available = 0
        general_total = 0
        categories = []
        for b in beds:
            categories.append(b.to_dict())
            if b.category and b.category.is_icu:
                icu_available += b.available_beds
                icu_total += b.total_beds
            else:
                general_available += b.available_beds
                general_total += b.total_beds

        available_doctors = Doctor.query.filter_by(
            hospital_id=h.id, status="active", availability_status="available"
        ).count()
        active_emergencies = EmergencyRequest.query.filter(
            EmergencyRequest.hospital_id == h.id,
            EmergencyRequest.status.in_(["pending", "acknowledged", "dispatched"]),
        ).count()

        items.append(
            {
                "id": h.id,
                "name": h.name,
                "code": h.code,
                "city": h.city,
                "state": h.state,
                "phone": h.phone,
                "address": h.address,
                "total_beds": sum(b.total_beds for b in beds),
                "available_beds": sum(b.available_beds for b in beds),
                "occupied_beds": sum(b.occupied_beds for b in beds),
                "icu_available": icu_available,
                "icu_total": icu_total,
                "general_available": general_available,
                "general_total": general_total,
                "available_doctors": available_doctors,
                "active_emergencies": active_emergencies,
                "categories": categories,
            }
        )

    return jsonify({"success": True, "items": items}), 200


@emergency_bp.route("/requests", methods=["POST"])
def submit_emergency_request():
    actor = _optional_authenticated_user()
    data = request.get_json(silent=True) or {}

    hospital_id = data.get("hospital_id")
    requester_name = clean_str(data.get("requester_name") or (actor.full_name if actor else ""), 150)
    requester_phone = clean_str(data.get("requester_phone") or (actor.mobile if actor else ""), 30)
    patient_name = clean_str(data.get("patient_name") or requester_name, 150)

    if not hospital_id or not requester_name or not is_valid_mobile(requester_phone) or not patient_name:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "hospital_id, requester_name, valid requester_phone, and patient_name are required.",
                }
            ),
            400,
        )

    patient_profile = actor.patient_profile if actor and actor.role == ROLE_PATIENT else None
    try:
        req = create_emergency_request(
            hospital_id=int(hospital_id),
            requester_name=requester_name,
            requester_phone=requester_phone,
            patient_name=patient_name,
            priority_level=data.get("priority_level", "high"),
            required_bed_type=clean_str(data.get("required_bed_type"), 40) or "ICU",
            patient_age=int(data["patient_age"]) if data.get("patient_age") not in (None, "") else None,
            symptoms_summary=clean_str(data.get("symptoms_summary"), 1000) or None,
            location_address=clean_str(data.get("location_address"), 500) or None,
            patient=patient_profile,
            actor_user=actor,
        )
    except ValueError as exc:
        return jsonify({"success": False, "message": str(exc)}), 400

    return jsonify({"success": True, "emergency": req.to_dict()}), 201


@emergency_bp.route("/requests", methods=["GET"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_PATIENT)
def list_emergency_requests():
    role = g.current_user.role
    query = EmergencyRequest.query
    if role == ROLE_HOSPITAL_ADMIN or role == ROLE_DOCTOR:
        query = query.filter_by(hospital_id=g.current_hospital_id)
    elif role == ROLE_PATIENT:
        query = query.filter(
            db.or_(
                EmergencyRequest.requester_user_id == g.current_user.id,
                EmergencyRequest.patient_id == g.patient.id,
            )
        )
    elif role == ROLE_SUPER_ADMIN:
        hospital_id = request.args.get("hospital_id")
        if hospital_id:
            query = query.filter_by(hospital_id=int(hospital_id))

    status = clean_str(request.args.get("status"), 30).lower()
    if status:
        query = query.filter_by(status=status)

    query = query.order_by(EmergencyRequest.created_at.desc())
    result = paginate_query(query, lambda e: e.to_dict())
    return jsonify({"success": True, **result}), 200


@emergency_bp.route("/requests/<int:emergency_id>/status", methods=["PATCH"])
@role_required(ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_SUPER_ADMIN)
def patch_emergency_status(emergency_id: int):
    req = EmergencyRequest.query.get(emergency_id)
    if not req:
        return jsonify({"success": False, "message": "Emergency request not found."}), 404

    if g.current_user.role in (ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR):
        err = enforce_hospital_scope(req.hospital_id)
        if err:
            return err

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 30).lower()
    assigned_doctor_id = data.get("assigned_doctor_id")
    response_notes = clean_str(data.get("response_notes"), 1000) or None

    try:
        updated = update_emergency_status(
            emergency_req=req,
            new_status=new_status,
            actor_user=g.current_user,
            assigned_doctor_id=int(assigned_doctor_id) if assigned_doctor_id else None,
            response_notes=response_notes,
        )
    except ValueError as exc:
        return jsonify({"success": False, "message": str(exc)}), 400

    return jsonify({"success": True, "emergency": updated.to_dict()}), 200
