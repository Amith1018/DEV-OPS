from datetime import date, datetime, timedelta

from flask import Blueprint, g, jsonify, request

from app.extensions import db
from app.middleware.auth_middleware import doctor_required
from app.models import (
    Appointment,
    AppointmentSlot,
    Doctor,
    DoctorAvailability,
    Hospital,
    Patient,
)
from app.services.analytics_service import get_doctor_dashboard_metrics
from app.services.appointment_service import transition_appointment_status
from app.utils import clean_str, is_valid_time_24h, paginate_query, parse_iso_date

doctor_portal_bp = Blueprint("doctor_portal", __name__)
doctors_public_bp = Blueprint("doctors_public", __name__)

DEFAULT_TIME_SLOTS = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
]


@doctor_portal_bp.route("/dashboard", methods=["GET"])
@doctor_required
def dashboard():
    metrics = get_doctor_dashboard_metrics(g.doctor.id)
    return (
        jsonify(
            {
                "success": True,
                "doctor": g.doctor.to_dict(include_schedule=True),
                **metrics,
            }
        ),
        200,
    )


@doctor_portal_bp.route("/profile", methods=["GET"])
@doctor_required
def get_profile():
    return jsonify({"success": True, "doctor": g.doctor.to_dict(include_schedule=True)}), 200


@doctor_portal_bp.route("/profile", methods=["PUT"])
@doctor_required
def update_profile():
    data = request.get_json(silent=True) or {}
    for field in ("qualification", "bio", "available_days"):
        if field in data:
            setattr(g.doctor, field, clean_str(data[field], 1000))
    if "availability_status" in data and data["availability_status"] in ("available", "busy", "on_leave", "offline"):
        g.doctor.availability_status = data["availability_status"]
    if "consultation_fee" in data:
        g.doctor.consultation_fee = float(data["consultation_fee"])
    db.session.commit()
    return jsonify({"success": True, "doctor": g.doctor.to_dict(include_schedule=True)}), 200


@doctor_portal_bp.route("/appointments", methods=["GET"])
@doctor_required
def list_appointments():
    query = Appointment.query.filter_by(
        doctor_id=g.doctor.id,
        hospital_id=g.current_hospital_id,
    )
    status = clean_str(request.args.get("status"), 30).lower()
    apt_date = parse_iso_date(request.args.get("date"))
    if status:
        query = query.filter_by(status=status)
    if apt_date:
        query = query.filter_by(appointment_date=apt_date)
    query = query.order_by(Appointment.appointment_date.asc(), Appointment.appointment_time.asc())
    result = paginate_query(query, lambda a: a.to_dict(include_clinical=True))
    return jsonify({"success": True, **result}), 200


@doctor_portal_bp.route("/appointments/<int:appointment_id>/status", methods=["PATCH"])
@doctor_required
def update_appointment_status(appointment_id: int):
    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({"success": False, "message": "Appointment not found."}), 404
    if appointment.doctor_id != g.doctor.id or appointment.hospital_id != g.current_hospital_id:
        return jsonify({"success": False, "message": "You are not authorized to access this appointment."}), 403

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 30).lower() or appointment.status
    reason = clean_str(data.get("reason"), 500) or None
    clinical_notes = data.get("clinical_notes")

    try:
        updated, email_sent = transition_appointment_status(
            appointment=appointment,
            new_status=new_status,
            actor_user=g.current_user,
            reason=reason,
            clinical_notes=clinical_notes,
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


@doctor_portal_bp.route("/availability", methods=["GET"])
@doctor_required
def get_availability():
    schedule = [a.to_dict() for a in g.doctor.availabilities.order_by(DoctorAvailability.id.asc()).all()]
    return (
        jsonify(
            {
                "success": True,
                "availability_status": g.doctor.availability_status,
                "available_days": g.doctor.available_days,
                "schedule": schedule,
            }
        ),
        200,
    )


@doctor_portal_bp.route("/availability", methods=["PUT"])
@doctor_required
def update_availability():
    data = request.get_json(silent=True) or {}
    if "availability_status" in data and data["availability_status"] in ("available", "busy", "on_leave", "offline"):
        g.doctor.availability_status = data["availability_status"]
    if "available_days" in data:
        g.doctor.available_days = clean_str(data["available_days"], 150)

    schedule_items = data.get("schedule")
    if isinstance(schedule_items, list):
        DoctorAvailability.query.filter_by(doctor_id=g.doctor.id).delete()
        for item in schedule_items:
            day = clean_str(item.get("day_of_week"), 10)
            start_t = clean_str(item.get("start_time"), 10)
            end_t = clean_str(item.get("end_time"), 10)
            if not day or not is_valid_time_24h(start_t) or not is_valid_time_24h(end_t):
                return jsonify({"success": False, "message": "Valid day_of_week and HH:MM start/end times required."}), 400
            db.session.add(
                DoctorAvailability(
                    doctor_id=g.doctor.id,
                    hospital_id=g.current_hospital_id,
                    day_of_week=day,
                    start_time=start_t,
                    end_time=end_t,
                    slot_duration_minutes=int(item.get("slot_duration_minutes", 30) or 30),
                    is_active=bool(item.get("is_active", True)),
                )
            )
    db.session.commit()
    return get_availability()


@doctor_portal_bp.route("/patients", methods=["GET"])
@doctor_required
def list_assigned_patients():
    patient_ids = [
        r[0]
        for r in db.session.query(Appointment.patient_id)
        .filter_by(doctor_id=g.doctor.id, hospital_id=g.current_hospital_id)
        .distinct()
        .all()
    ]
    if not patient_ids:
        return jsonify({"success": True, "items": [], "pagination": {"page": 1, "per_page": 20, "total": 0, "pages": 0}}), 200
    query = Patient.query.filter(Patient.id.in_(patient_ids)).order_by(Patient.created_at.desc())
    result = paginate_query(query, lambda p: p.to_dict(include_clinical=True, include_contact=True))
    return jsonify({"success": True, **result}), 200


# ---------------- PUBLIC DOCTORS & SLOT LOOKUP ----------------


@doctors_public_bp.route("", methods=["GET"])
def public_list_doctors():
    query = (
        Doctor.query.join(Hospital, Doctor.hospital_id == Hospital.id)
        .filter(Hospital.status == "active", Hospital.is_deleted.is_(False), Doctor.status == "active")
    )
    hospital_id = request.args.get("hospital_id")
    department_id = request.args.get("department_id")
    specialization = clean_str(request.args.get("specialization"), 120)
    search = clean_str(request.args.get("search"), 150)

    if hospital_id:
        query = query.filter(Doctor.hospital_id == int(hospital_id))
    if department_id:
        query = query.filter(Doctor.department_id == int(department_id))
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f"%{specialization}%"))
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Doctor.doctor_name.ilike(like), Doctor.specialization.ilike(like)))

    query = query.order_by(Doctor.doctor_name.asc())
    result = paginate_query(query, lambda d: d.to_dict(include_schedule=True))
    return jsonify({"success": True, **result}), 200


@doctors_public_bp.route("/<int:doctor_id>/slots", methods=["GET"])
def get_doctor_available_slots(doctor_id: int):
    doctor = Doctor.query.get(doctor_id)
    if not doctor or doctor.status != "active":
        return jsonify({"success": False, "message": "Doctor not found."}), 404
    if not doctor.hospital or doctor.hospital.status != "active":
        return jsonify({"success": False, "message": "Hospital is not active."}), 404

    slot_date = parse_iso_date(request.args.get("date")) or date.today()
    booked_times = {
        a.appointment_time
        for a in Appointment.query.filter(
            Appointment.doctor_id == doctor.id,
            Appointment.appointment_date == slot_date,
            Appointment.status.notin_(["cancelled", "rejected"]),
        ).all()
    }

    # Build slots from DoctorAvailability for that weekday if defined, else DEFAULT_TIME_SLOTS
    weekday = slot_date.strftime("%a")
    windows = doctor.availabilities.filter_by(day_of_week=weekday, is_active=True).all()
    candidate_times = []
    if windows:
        for w in windows:
            cur = datetime.strptime(w.start_time, "%H:%M")
            end = datetime.strptime(w.end_time, "%H:%M")
            step = timedelta(minutes=max(10, int(w.slot_duration_minutes or 30)))
            while cur < end:
                candidate_times.append(cur.strftime("%H:%M"))
                cur += step
    else:
        candidate_times = list(DEFAULT_TIME_SLOTS)

    blocked = {
        s.start_time
        for s in AppointmentSlot.query.filter_by(
            doctor_id=doctor.id, slot_date=slot_date, is_blocked=True
        ).all()
    }

    slots = [
        {
            "time": t,
            "available": t not in booked_times and t not in blocked,
        }
        for t in candidate_times
    ]
    return jsonify({"success": True, "date": slot_date.isoformat(), "doctor_id": doctor.id, "slots": slots}), 200
