from flask import Blueprint, g, jsonify, request

from app.extensions import db
from app.middleware.auth_middleware import enforce_hospital_scope, hospital_admin_required
from app.models import (
    Appointment,
    BedAvailability,
    BedCategory,
    Department,
    Doctor,
    EmergencyRequest,
    Hospital,
    Patient,
    User,
)
from app.services.analytics_service import get_hospital_dashboard_metrics
from app.services.appointment_service import transition_appointment_status
from app.services.audit_service import record_audit
from app.services.bed_service import update_bed_counts
from app.services.emergency_service import update_emergency_status
from app.utils import (
    ROLE_DOCTOR,
    clean_str,
    is_valid_email,
    is_valid_mobile,
    normalize_mobile,
    paginate_query,
    validate_password_strength,
)

hospital_admin_bp = Blueprint("hospital_admin", __name__)


@hospital_admin_bp.route("/dashboard", methods=["GET"])
@hospital_admin_required
def dashboard():
    metrics = get_hospital_dashboard_metrics(g.current_hospital_id)
    hospital = Hospital.query.get(g.current_hospital_id)
    return jsonify({"success": True, "hospital": hospital.to_dict(), **metrics}), 200


@hospital_admin_bp.route("/profile", methods=["GET"])
@hospital_admin_required
def get_profile():
    hospital = Hospital.query.get(g.current_hospital_id)
    return jsonify({"success": True, "hospital": hospital.to_dict(include_stats=True)}), 200


@hospital_admin_bp.route("/profile", methods=["PUT"])
@hospital_admin_required
def update_profile():
    data = request.get_json(silent=True) or {}
    if "hospital_id" in data:
        err = enforce_hospital_scope(data["hospital_id"])
        if err:
            return err

    hospital = Hospital.query.get(g.current_hospital_id)
    for field in ("name", "phone", "address", "city", "state", "postal_code", "website", "logo_url", "description", "documents_json"):
        if field in data:
            setattr(hospital, field, clean_str(data[field], 2000) or None)
    if "email" in data:
        email = clean_str(data["email"], 150).lower()
        if not is_valid_email(email):
            return jsonify({"success": False, "message": "Invalid email address."}), 400
        hospital.email = email
    if "emergency_capable" in data:
        hospital.emergency_capable = bool(data["emergency_capable"])

    record_audit(
        action="hospital_admin.profile_updated",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
    )
    db.session.commit()
    return jsonify({"success": True, "hospital": hospital.to_dict(include_stats=True)}), 200


# ---------------- DEPARTMENT MANAGEMENT ----------------


@hospital_admin_bp.route("/departments", methods=["GET"])
@hospital_admin_required
def list_departments():
    depts = (
        Department.query.filter_by(hospital_id=g.current_hospital_id)
        .order_by(Department.name.asc())
        .all()
    )
    return jsonify({"success": True, "items": [d.to_dict() for d in depts]}), 200


@hospital_admin_bp.route("/departments", methods=["POST"])
@hospital_admin_required
def create_department():
    data = request.get_json(silent=True) or {}
    if "hospital_id" in data:
        err = enforce_hospital_scope(data["hospital_id"])
        if err:
            return err

    name = clean_str(data.get("name"), 120)
    if not name:
        return jsonify({"success": False, "message": "Department name is required."}), 400

    if Department.query.filter_by(hospital_id=g.current_hospital_id, name=name).first():
        return jsonify({"success": False, "message": "Department already exists in this hospital."}), 409

    dept = Department(
        hospital_id=g.current_hospital_id,
        name=name,
        code=clean_str(data.get("code"), 30).upper() or None,
        description=clean_str(data.get("description"), 1000) or None,
        floor_or_wing=clean_str(data.get("floor_or_wing"), 80) or None,
        status="active",
    )
    db.session.add(dept)
    record_audit(
        action="department.created",
        target_type="department",
        actor_user=g.current_user,
        hospital_id=g.current_hospital_id,
        metadata={"name": name},
    )
    db.session.commit()
    return jsonify({"success": True, "department": dept.to_dict()}), 201


@hospital_admin_bp.route("/departments/<int:dept_id>", methods=["PUT"])
@hospital_admin_required
def update_department(dept_id: int):
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({"success": False, "message": "Department not found."}), 404
    err = enforce_hospital_scope(dept.hospital_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    for field in ("name", "code", "description", "floor_or_wing"):
        if field in data:
            setattr(dept, field, clean_str(data[field], 1000) or None)
    if "status" in data and data["status"] in ("active", "inactive"):
        dept.status = data["status"]

    db.session.commit()
    return jsonify({"success": True, "department": dept.to_dict()}), 200


# ---------------- DOCTOR MANAGEMENT ----------------


@hospital_admin_bp.route("/doctors", methods=["GET"])
@hospital_admin_required
def list_doctors():
    query = Doctor.query.filter_by(hospital_id=g.current_hospital_id)
    dept_id = request.args.get("department_id")
    search = clean_str(request.args.get("search"), 150)
    if dept_id:
        query = query.filter_by(department_id=int(dept_id))
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Doctor.doctor_name.ilike(like), Doctor.specialization.ilike(like)))
    query = query.order_by(Doctor.created_at.desc())
    result = paginate_query(query, lambda d: d.to_dict(include_schedule=True))
    return jsonify({"success": True, **result}), 200


@hospital_admin_bp.route("/doctors", methods=["POST"])
@hospital_admin_required
def create_doctor():
    data = request.get_json(silent=True) or {}
    if "hospital_id" in data:
        err = enforce_hospital_scope(data["hospital_id"])
        if err:
            return err

    doctor_name = clean_str(data.get("doctor_name") or data.get("full_name"), 150)
    email = clean_str(data.get("email"), 150).lower()
    mobile = normalize_mobile(data.get("mobile", ""))
    password = data.get("password", "")
    specialization = clean_str(data.get("specialization"), 120)
    qualification = clean_str(data.get("qualification"), 150) or "MBBS, MD"

    if not doctor_name or not is_valid_email(email) or not is_valid_mobile(mobile) or not specialization:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "doctor_name, valid email, valid mobile, and specialization are required.",
                }
            ),
            400,
        )

    pw_ok, pw_err = validate_password_strength(password)
    if not pw_ok:
        return jsonify({"success": False, "message": pw_err}), 400

    if User.query.filter_by(email=email).first() or User.query.filter_by(mobile=mobile).first():
        return jsonify({"success": False, "message": "User with this email or mobile already exists."}), 409

    department_id = data.get("department_id")
    if department_id:
        dept = Department.query.filter_by(id=department_id, hospital_id=g.current_hospital_id).first()
        if not dept:
            return jsonify({"success": False, "message": "Department does not belong to your hospital."}), 400

    user = User(
        full_name=doctor_name,
        email=email,
        mobile=mobile,
        role=ROLE_DOCTOR,
        status="active",
        is_verified=True,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    doctor = Doctor(
        user_id=user.id,
        hospital_id=g.current_hospital_id,
        department_id=department_id,
        doctor_name=doctor_name,
        specialization=specialization,
        qualification=qualification,
        license_number=clean_str(data.get("license_number"), 80) or None,
        experience_years=int(data.get("experience_years", 0) or 0),
        consultation_fee=float(data.get("consultation_fee", 500) or 500),
        available_days=clean_str(data.get("available_days"), 150) or "Mon, Tue, Wed, Thu, Fri",
        bio=clean_str(data.get("bio"), 1000) or None,
        status="active",
    )
    db.session.add(doctor)
    record_audit(
        action="doctor.created",
        target_type="doctor",
        target_id=user.id,
        actor_user=g.current_user,
        hospital_id=g.current_hospital_id,
        metadata={"doctor_name": doctor_name, "specialization": specialization},
    )
    db.session.commit()
    return jsonify({"success": True, "doctor": doctor.to_dict()}), 201


@hospital_admin_bp.route("/doctors/<int:doctor_id>", methods=["PUT"])
@hospital_admin_required
def update_doctor(doctor_id: int):
    doctor = Doctor.query.get(doctor_id)
    if not doctor:
        return jsonify({"success": False, "message": "Doctor not found."}), 404
    err = enforce_hospital_scope(doctor.hospital_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    if "department_id" in data and data["department_id"]:
        dept = Department.query.filter_by(id=data["department_id"], hospital_id=g.current_hospital_id).first()
        if not dept:
            return jsonify({"success": False, "message": "Invalid department for this hospital."}), 400
        doctor.department_id = dept.id

    for field in ("doctor_name", "specialization", "qualification", "available_days", "bio"):
        if field in data:
            setattr(doctor, field, clean_str(data[field], 1000))
    if "doctor_name" in data and doctor.user:
        doctor.user.full_name = doctor.doctor_name
    if "experience_years" in data:
        doctor.experience_years = int(data["experience_years"])
    if "consultation_fee" in data:
        doctor.consultation_fee = float(data["consultation_fee"])
    if "availability_status" in data and data["availability_status"] in ("available", "busy", "on_leave", "offline"):
        doctor.availability_status = data["availability_status"]
    if "status" in data and data["status"] in ("active", "inactive"):
        doctor.status = data["status"]
        if doctor.user:
            doctor.user.status = data["status"]

    db.session.commit()
    return jsonify({"success": True, "doctor": doctor.to_dict()}), 200


@hospital_admin_bp.route("/doctors/<int:doctor_id>", methods=["DELETE"])
@hospital_admin_required
def delete_doctor(doctor_id: int):
    doctor = Doctor.query.get(doctor_id)
    if not doctor:
        return jsonify({"success": False, "message": "Doctor not found."}), 404
    err = enforce_hospital_scope(doctor.hospital_id)
    if err:
        return err

    active_appts = Appointment.query.filter(
        Appointment.doctor_id == doctor.id,
        Appointment.status.in_(["pending", "confirmed"]),
    ).count()
    if active_appts > 0:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Cannot delete doctor with pending or confirmed appointments. Cancel or reassign appointments first, or deactivate the doctor.",
                }
            ),
            409,
        )

    historical_appts = Appointment.query.filter_by(doctor_id=doctor.id).count()
    if historical_appts > 0:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Doctor has historical appointment records and cannot be hard-deleted. Please deactivate instead.",
                }
            ),
            409,
        )

    EmergencyRequest.query.filter_by(assigned_doctor_id=doctor.id).update(
        {"assigned_doctor_id": None}
    )
    user = doctor.user
    doctor_name = doctor.doctor_name
    db.session.delete(doctor)
    if user:
        db.session.delete(user)

    record_audit(
        action="doctor.deleted",
        target_type="doctor",
        target_id=doctor_id,
        actor_user=g.current_user,
        hospital_id=g.current_hospital_id,
        metadata={"doctor_name": doctor_name},
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Doctor deleted successfully."}), 200


# ---------------- PATIENT & APPOINTMENT MANAGEMENT ----------------


@hospital_admin_bp.route("/patients", methods=["GET"])
@hospital_admin_required
def list_patients():
    patient_ids_from_appts = (
        db.session.query(Appointment.patient_id)
        .filter_by(hospital_id=g.current_hospital_id)
        .distinct()
        .all()
    )
    pid_list = [r[0] for r in patient_ids_from_appts]
    query = Patient.query.join(User, Patient.user_id == User.id).filter(
        db.or_(
            Patient.primary_hospital_id == g.current_hospital_id,
            Patient.id.in_(pid_list) if pid_list else False,
        )
    )
    search = clean_str(request.args.get("search"), 150)
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(User.full_name.ilike(like), User.email.ilike(like), User.mobile.ilike(like)))
    query = query.order_by(Patient.created_at.desc())
    result = paginate_query(query, lambda p: p.to_dict(include_clinical=False, include_contact=True))
    return jsonify({"success": True, **result}), 200


@hospital_admin_bp.route("/appointments", methods=["GET"])
@hospital_admin_required
def list_appointments():
    query = Appointment.query.filter_by(hospital_id=g.current_hospital_id)
    status = clean_str(request.args.get("status"), 30).lower()
    doctor_id = request.args.get("doctor_id")
    if status:
        query = query.filter_by(status=status)
    if doctor_id:
        query = query.filter_by(doctor_id=int(doctor_id))
    query = query.order_by(Appointment.appointment_date.desc(), Appointment.created_at.desc())
    result = paginate_query(query, lambda a: a.to_dict(include_clinical=True))
    return jsonify({"success": True, **result}), 200


@hospital_admin_bp.route("/appointments/<int:appointment_id>/status", methods=["PATCH"])
@hospital_admin_required
def update_appointment_status(appointment_id: int):
    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({"success": False, "message": "Appointment not found."}), 404
    err = enforce_hospital_scope(appointment.hospital_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 30).lower()
    reason = clean_str(data.get("reason"), 500) or None

    try:
        updated, email_sent = transition_appointment_status(
            appointment=appointment,
            new_status=new_status,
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


# ---------------- BED MANAGEMENT ----------------


@hospital_admin_bp.route("/beds", methods=["GET"])
@hospital_admin_required
def get_beds():
    categories = BedCategory.query.filter_by(hospital_id=g.current_hospital_id).all()
    items = [c.to_dict() for c in categories]
    availabilities = BedAvailability.query.filter_by(hospital_id=g.current_hospital_id).all()
    summary = {
        "total_beds": sum(a.total_beds for a in availabilities),
        "occupied_beds": sum(a.occupied_beds for a in availabilities),
        "reserved_beds": sum(a.reserved_beds for a in availabilities),
        "available_beds": sum(a.available_beds for a in availabilities),
    }
    return jsonify({"success": True, "categories": items, "summary": summary}), 200


@hospital_admin_bp.route("/beds/categories", methods=["POST"])
@hospital_admin_required
def add_bed_category():
    data = request.get_json(silent=True) or {}
    if "hospital_id" in data:
        err = enforce_hospital_scope(data["hospital_id"])
        if err:
            return err

    name = clean_str(data.get("name"), 100)
    code = clean_str(data.get("code"), 40).upper()
    if not name or not code:
        return jsonify({"success": False, "message": "Bed category name and code are required."}), 400

    if BedCategory.query.filter_by(hospital_id=g.current_hospital_id, code=code).first():
        return jsonify({"success": False, "message": "Bed category code already exists."}), 409

    total_beds = int(data.get("total_beds", 0) or 0)
    occupied_beds = int(data.get("occupied_beds", 0) or 0)
    reserved_beds = int(data.get("reserved_beds", 0) or 0)
    if total_beds < 0 or occupied_beds < 0 or reserved_beds < 0 or occupied_beds + reserved_beds > total_beds:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Invalid bed counts: occupied and reserved beds cannot exceed total capacity.",
                }
            ),
            400,
        )

    cat = BedCategory(
        hospital_id=g.current_hospital_id,
        name=name,
        code=code,
        description=clean_str(data.get("description"), 500) or None,
        is_icu=bool(data.get("is_icu", False)),
    )
    db.session.add(cat)
    db.session.flush()

    avail = BedAvailability(
        hospital_id=g.current_hospital_id,
        category_id=cat.id,
        total_beds=total_beds,
        occupied_beds=occupied_beds,
        reserved_beds=reserved_beds,
        updated_by=g.current_user.id,
    )
    avail.recalculate_available()
    db.session.add(avail)
    db.session.commit()
    return jsonify({"success": True, "category": cat.to_dict()}), 201


@hospital_admin_bp.route("/beds", methods=["PUT"])
@hospital_admin_required
def update_beds():
    data = request.get_json(silent=True) or {}
    if "hospital_id" in data:
        err = enforce_hospital_scope(data["hospital_id"])
        if err:
            return err

    category_id = data.get("category_id")
    if not category_id:
        return jsonify({"success": False, "message": "category_id is required."}), 400

    try:
        avail = update_bed_counts(
            hospital_id=g.current_hospital_id,
            category_id=int(category_id),
            total_beds=int(data.get("total_beds", 0)),
            occupied_beds=int(data.get("occupied_beds", 0)),
            reserved_beds=int(data.get("reserved_beds", 0)),
            updated_by=g.current_user.id,
        )
        record_audit(
            action="beds.updated",
            target_type="bed_availability",
            target_id=avail.id,
            actor_user=g.current_user,
            hospital_id=g.current_hospital_id,
            metadata={
                "category_id": category_id,
                "total": avail.total_beds,
                "occupied": avail.occupied_beds,
                "available": avail.available_beds,
            },
        )
        db.session.commit()
    except LookupError as exc:
        return jsonify({"success": False, "message": str(exc)}), 404
    except ValueError as exc:
        return jsonify({"success": False, "message": str(exc)}), 400

    return jsonify({"success": True, "bed_availability": avail.to_dict()}), 200


# ---------------- EMERGENCY MANAGEMENT ----------------


@hospital_admin_bp.route("/emergencies", methods=["GET"])
@hospital_admin_required
def list_emergencies():
    query = EmergencyRequest.query.filter_by(hospital_id=g.current_hospital_id)
    status = clean_str(request.args.get("status"), 30).lower()
    if status:
        query = query.filter_by(status=status)
    query = query.order_by(EmergencyRequest.created_at.desc())
    result = paginate_query(query, lambda e: e.to_dict())
    return jsonify({"success": True, **result}), 200


@hospital_admin_bp.route("/emergencies/<int:emergency_id>/status", methods=["PATCH"])
@hospital_admin_required
def respond_to_emergency(emergency_id: int):
    req = EmergencyRequest.query.get(emergency_id)
    if not req:
        return jsonify({"success": False, "message": "Emergency request not found."}), 404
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
