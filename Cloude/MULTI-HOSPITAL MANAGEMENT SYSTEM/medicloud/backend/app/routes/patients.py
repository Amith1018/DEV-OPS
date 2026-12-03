from flask import Blueprint, g, jsonify, request

from app.extensions import db
from app.middleware.auth_middleware import patient_required
from app.models import Appointment, Doctor, Hospital
from app.services.appointment_service import book_appointment, transition_appointment_status
from app.utils import clean_str, paginate_query, parse_iso_date

patient_bp = Blueprint("patients", __name__)


@patient_bp.route("/dashboard", methods=["GET"])
@patient_required
def dashboard():
    appts = Appointment.query.filter_by(patient_id=g.patient.id).order_by(
        Appointment.appointment_date.desc(), Appointment.created_at.desc()
    ).all()
    upcoming = [a.to_dict(include_clinical=True) for a in appts if a.status in ("pending", "confirmed")]
    previous = [a.to_dict(include_clinical=True) for a in appts if a.status in ("completed", "cancelled", "rejected")]
    active_hospitals = Hospital.query.filter_by(status="active", is_deleted=False).count()
    active_doctors = (
        Doctor.query.join(Hospital, Doctor.hospital_id == Hospital.id)
        .filter(Hospital.status == "active", Hospital.is_deleted.is_(False), Doctor.status == "active")
        .count()
    )
    return (
        jsonify(
            {
                "success": True,
                "patient": g.patient.to_dict(include_clinical=True),
                "kpis": {
                    "upcoming_appointments": len(upcoming),
                    "previous_appointments": len(previous),
                    "total_appointments": len(appts),
                    "available_hospitals": active_hospitals,
                    "available_doctors": active_doctors,
                },
                "upcoming": upcoming[:10],
                "previous": previous[:10],
            }
        ),
        200,
    )


@patient_bp.route("/profile", methods=["GET"])
@patient_required
def get_profile():
    return jsonify({"success": True, "patient": g.patient.to_dict(include_clinical=True)}), 200


@patient_bp.route("/profile", methods=["PUT"])
@patient_required
def update_profile():
    data = request.get_json(silent=True) or {}
    if "full_name" in data and g.current_user:
        g.current_user.full_name = clean_str(data["full_name"], 150) or g.current_user.full_name
    for field in ("gender", "blood_group", "emergency_contact_name", "emergency_contact_phone", "address", "city", "state"):
        if field in data:
            setattr(g.patient, field, clean_str(data[field], 500) or None)
    if "age" in data and data["age"] not in (None, ""):
        g.patient.age = int(data["age"])
    if "date_of_birth" in data:
        g.patient.date_of_birth = parse_iso_date(data["date_of_birth"])
    if "primary_hospital_id" in data and data["primary_hospital_id"]:
        hosp = Hospital.query.filter_by(id=data["primary_hospital_id"], status="active", is_deleted=False).first()
        if hosp:
            g.patient.primary_hospital_id = hosp.id
    db.session.commit()
    return jsonify({"success": True, "patient": g.patient.to_dict(include_clinical=True)}), 200


@patient_bp.route("/hospitals", methods=["GET"])
@patient_required
def list_hospitals():
    query = Hospital.query.filter_by(status="active", is_deleted=False)
    search = clean_str(request.args.get("search"), 150)
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Hospital.name.ilike(like), Hospital.city.ilike(like)))
    query = query.order_by(Hospital.name.asc())
    result = paginate_query(query, lambda h: h.to_dict(include_stats=True))
    return jsonify({"success": True, **result}), 200


@patient_bp.route("/doctors", methods=["GET"])
@patient_required
def list_doctors():
    query = (
        Doctor.query.join(Hospital, Doctor.hospital_id == Hospital.id)
        .filter(Hospital.status == "active", Hospital.is_deleted.is_(False), Doctor.status == "active")
    )
    hospital_id = request.args.get("hospital_id")
    department_id = request.args.get("department_id")
    search = clean_str(request.args.get("search"), 150)
    if hospital_id:
        query = query.filter(Doctor.hospital_id == int(hospital_id))
    if department_id:
        query = query.filter(Doctor.department_id == int(department_id))
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Doctor.doctor_name.ilike(like), Doctor.specialization.ilike(like)))
    query = query.order_by(Doctor.doctor_name.asc())
    result = paginate_query(query, lambda d: d.to_dict(include_schedule=True))
    return jsonify({"success": True, **result}), 200


@patient_bp.route("/appointments", methods=["GET"])
@patient_required
def list_appointments():
    query = Appointment.query.filter_by(patient_id=g.patient.id)
    status = clean_str(request.args.get("status"), 30).lower()
    if status:
        query = query.filter_by(status=status)
    query = query.order_by(Appointment.appointment_date.desc(), Appointment.created_at.desc())
    result = paginate_query(query, lambda a: a.to_dict(include_clinical=True))
    return jsonify({"success": True, **result}), 200


@patient_bp.route("/appointments", methods=["POST"])
@patient_required
def create_appointment():
    data = request.get_json(silent=True) or {}
    hospital_id = data.get("hospital_id")
    doctor_id = data.get("doctor_id")
    department_id = data.get("department_id")
    apt_date = parse_iso_date(data.get("appointment_date"))
    apt_time = clean_str(data.get("appointment_time"), 20)
    reason = clean_str(data.get("reason"), 1000) or None

    if not hospital_id or not doctor_id or not apt_date or not apt_time:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "hospital_id, doctor_id, appointment_date (YYYY-MM-DD), and appointment_time are required.",
                }
            ),
            400,
        )

    try:
        appointment, email_sent = book_appointment(
            patient=g.patient,
            hospital_id=int(hospital_id),
            doctor_id=int(doctor_id),
            appointment_date=apt_date,
            appointment_time=apt_time,
            department_id=int(department_id) if department_id else None,
            reason=reason,
            actor_user=g.current_user,
        )
    except FileExistsError as exc:
        return jsonify({"success": False, "message": str(exc)}), 409
    except ValueError as exc:
        return jsonify({"success": False, "message": str(exc)}), 400

    return (
        jsonify(
            {
                "success": True,
                "message": "Appointment booked successfully.",
                "appointment": appointment.to_dict(include_clinical=True),
                "confirmation_email_sent": email_sent,
            }
        ),
        201,
    )


@patient_bp.route("/appointments/<int:appointment_id>/cancel", methods=["PATCH"])
@patient_required
def cancel_appointment(appointment_id: int):
    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({"success": False, "message": "Appointment not found."}), 404
    if appointment.patient_id != g.patient.id:
        return jsonify({"success": False, "message": "You may only cancel your own appointments."}), 403

    data = request.get_json(silent=True) or {}
    reason = clean_str(data.get("reason"), 500) or "Cancelled by patient."
    try:
        updated, email_sent = transition_appointment_status(
            appointment=appointment,
            new_status="cancelled",
            actor_user=g.current_user,
            reason=reason,
        )
    except ValueError as exc:
        return jsonify({"success": False, "message": str(exc)}), 400

    return (
        jsonify(
            {
                "success": True,
                "appointment": updated.to_dict(include_clinical=True),
                "email_notified": email_sent,
            }
        ),
        200,
    )
