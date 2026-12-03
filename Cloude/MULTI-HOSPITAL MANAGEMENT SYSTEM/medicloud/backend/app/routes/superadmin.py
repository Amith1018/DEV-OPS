import json
from datetime import datetime

from flask import Blueprint, g, jsonify, request

from app.extensions import db
from app.middleware.auth_middleware import super_admin_required
from app.models import (
    Appointment,
    AuditLog,
    BedAvailability,
    Department,
    Doctor,
    EmergencyRequest,
    Hospital,
    HospitalAdmin,
    Patient,
    PlatformSetting,
    User,
)
from app.services.analytics_service import (
    get_superadmin_analytics,
    get_superadmin_dashboard_metrics,
)
from app.services.audit_service import record_audit
from app.services.bed_service import create_default_beds_for_hospital
from app.services.email_service import dispatch_email
from app.services.notification_service import create_notification
from app.utils import (
    ROLE_HOSPITAL_ADMIN,
    clean_str,
    generate_code,
    is_valid_email,
    is_valid_mobile,
    normalize_mobile,
    paginate_query,
    parse_iso_date,
    validate_password_strength,
)

superadmin_bp = Blueprint("superadmin", __name__)


@superadmin_bp.route("/dashboard", methods=["GET"])
@super_admin_required
def dashboard():
    metrics = get_superadmin_dashboard_metrics()
    return jsonify({"success": True, **metrics}), 200


@superadmin_bp.route("/analytics", methods=["GET"])
@super_admin_required
def analytics():
    data = get_superadmin_analytics()
    return jsonify({"success": True, **data}), 200


# ---------------- HOSPITAL MANAGEMENT ----------------


@superadmin_bp.route("/hospitals", methods=["GET"])
@super_admin_required
def list_hospitals():
    query = Hospital.query
    include_archived = request.args.get("include_archived", "false").lower() == "true"
    if not include_archived:
        query = query.filter_by(is_deleted=False)

    status = clean_str(request.args.get("status"), 20).lower()
    if status:
        query = query.filter_by(status=status)

    search = clean_str(request.args.get("search"), 150)
    if search:
        like = f"%{search}%"
        query = query.filter(
            db.or_(
                Hospital.name.ilike(like),
                Hospital.code.ilike(like),
                Hospital.city.ilike(like),
                Hospital.state.ilike(like),
            )
        )

    query = query.order_by(Hospital.created_at.desc())
    result = paginate_query(query, lambda h: h.to_dict(include_stats=True))
    return jsonify({"success": True, **result}), 200


@superadmin_bp.route("/hospitals", methods=["POST"])
@super_admin_required
def create_hospital():
    data = request.get_json(silent=True) or {}
    required = ["name", "registration_number", "email", "phone", "address", "city", "state"]
    missing = [f for f in required if not clean_str(data.get(f))]
    if missing:
        return jsonify({"success": False, "message": f"Missing required fields: {', '.join(missing)}"}), 400

    email = clean_str(data["email"], 150).lower()
    if not is_valid_email(email):
        return jsonify({"success": False, "message": "Valid hospital email is required."}), 400

    reg_num = clean_str(data["registration_number"], 80)
    if Hospital.query.filter_by(registration_number=reg_num).first():
        return jsonify({"success": False, "message": "Hospital registration number already exists."}), 409

    code = clean_str(data.get("code"), 40).upper() or generate_code("HOSP")
    while Hospital.query.filter_by(code=code).first():
        code = generate_code("HOSP")

    initial_status = clean_str(data.get("status"), 20).lower() or "active"
    if initial_status not in ("pending", "active"):
        initial_status = "active"

    hospital = Hospital(
        name=clean_str(data["name"], 200),
        code=code,
        registration_number=reg_num,
        email=email,
        phone=clean_str(data["phone"], 30),
        address=clean_str(data["address"], 500),
        city=clean_str(data["city"], 100),
        state=clean_str(data["state"], 100),
        postal_code=clean_str(data.get("postal_code"), 20) or None,
        country=clean_str(data.get("country"), 80) or "India",
        website=clean_str(data.get("website"), 255) or None,
        logo_url=clean_str(data.get("logo_url"), 500) or None,
        description=clean_str(data.get("description"), 2000) or None,
        emergency_capable=bool(data.get("emergency_capable", True)),
        status=initial_status,
        approved_by=g.current_user.id if initial_status == "active" else None,
        approved_at=datetime.utcnow() if initial_status == "active" else None,
    )
    db.session.add(hospital)
    db.session.flush()
    create_default_beds_for_hospital(hospital.id)

    record_audit(
        action="hospital.created",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
        metadata={"name": hospital.name, "status": hospital.status},
    )
    db.session.commit()
    return jsonify({"success": True, "hospital": hospital.to_dict(include_stats=True)}), 201


@superadmin_bp.route("/hospitals/<int:hospital_id>", methods=["GET"])
@super_admin_required
def get_hospital_detail(hospital_id: int):
    hospital = Hospital.query.get(hospital_id)
    if not hospital:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    admins = [a.to_dict() for a in HospitalAdmin.query.filter_by(hospital_id=hospital.id).all()]
    departments = [d.to_dict() for d in Department.query.filter_by(hospital_id=hospital.id).all()]
    doctors = [d.to_dict() for d in Doctor.query.filter_by(hospital_id=hospital.id).all()]
    beds = [b.to_dict() for b in BedAvailability.query.filter_by(hospital_id=hospital.id).all()]
    recent_appts = [
        a.to_dict(include_clinical=False)
        for a in Appointment.query.filter_by(hospital_id=hospital.id)
        .order_by(Appointment.created_at.desc())
        .limit(20)
        .all()
    ]
    patient_ids = (
        db.session.query(Appointment.patient_id)
        .filter_by(hospital_id=hospital.id)
        .distinct()
        .all()
    )
    pid_list = [r[0] for r in patient_ids]
    patients = [
        p.to_dict(include_clinical=False, include_contact=False)
        for p in Patient.query.filter(
            db.or_(Patient.primary_hospital_id == hospital.id, Patient.id.in_(pid_list) if pid_list else False)
        ).limit(50).all()
    ]

    return (
        jsonify(
            {
                "success": True,
                "hospital": hospital.to_dict(include_stats=True),
                "admins": admins,
                "departments": departments,
                "doctors": doctors,
                "patients": patients,
                "beds": beds,
                "recent_appointments": recent_appts,
            }
        ),
        200,
    )


@superadmin_bp.route("/hospitals/<int:hospital_id>", methods=["PUT"])
@super_admin_required
def update_hospital(hospital_id: int):
    hospital = Hospital.query.get(hospital_id)
    if not hospital or hospital.is_deleted:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    data = request.get_json(silent=True) or {}
    for field in ("name", "phone", "address", "city", "state", "postal_code", "country", "website", "logo_url", "description"):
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
        action="hospital.updated",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
    )
    db.session.commit()
    return jsonify({"success": True, "hospital": hospital.to_dict(include_stats=True)}), 200


def _notify_hospital_admins(hospital: Hospital, title: str, message: str) -> None:
    admins = HospitalAdmin.query.filter_by(hospital_id=hospital.id).all()
    for admin in admins:
        create_notification(
            title=title,
            message=message,
            notification_type="hospital_status",
            recipient_role=ROLE_HOSPITAL_ADMIN,
            user_id=admin.user_id,
            hospital_id=hospital.id,
        )
        if admin.user:
            dispatch_email(
                email_type="appointment_status",
                to_email=admin.user.email,
                data={
                    "patient_name": admin.user.full_name,
                    "appointment_code": hospital.code,
                    "hospital_name": hospital.name,
                    "doctor_name": "MediCloud Platform Governance",
                    "appointment_date": datetime.utcnow().strftime("%Y-%m-%d"),
                    "appointment_time": "Immediate",
                    "status": hospital.status,
                    "reason": message,
                    "subject": f"MediCloud Hospital Status Update: {hospital.name} ({hospital.status.title()})",
                    "text_body": message,
                },
                idempotency_key=f"hosp-status-{hospital.id}-{hospital.status}-{int(datetime.utcnow().timestamp() // 60)}",
            )


@superadmin_bp.route("/hospitals/<int:hospital_id>/approve", methods=["PATCH"])
@super_admin_required
def approve_hospital(hospital_id: int):
    hospital = Hospital.query.get(hospital_id)
    if not hospital or hospital.is_deleted:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    hospital.status = "active"
    hospital.rejection_reason = None
    hospital.suspension_reason = None
    hospital.approved_by = g.current_user.id
    hospital.approved_at = datetime.utcnow()
    create_default_beds_for_hospital(hospital.id)

    record_audit(
        action="hospital.approved",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
    )
    db.session.commit()
    _notify_hospital_admins(
        hospital,
        "Hospital Approved",
        f"Your hospital {hospital.name} has been approved and is now Active on MediCloud.",
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Hospital approved.", "hospital": hospital.to_dict(include_stats=True)}), 200


@superadmin_bp.route("/hospitals/<int:hospital_id>/reject", methods=["PATCH"])
@super_admin_required
def reject_hospital(hospital_id: int):
    hospital = Hospital.query.get(hospital_id)
    if not hospital or hospital.is_deleted:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    data = request.get_json(silent=True) or {}
    reason = clean_str(data.get("reason"), 500) or "Application did not meet verification requirements."
    hospital.status = "rejected"
    hospital.rejection_reason = reason

    record_audit(
        action="hospital.rejected",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
        metadata={"reason": reason},
    )
    db.session.commit()
    _notify_hospital_admins(
        hospital,
        "Hospital Application Rejected",
        f"Hospital registration for {hospital.name} was rejected. Reason: {reason}",
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Hospital rejected.", "hospital": hospital.to_dict()}), 200


@superadmin_bp.route("/hospitals/<int:hospital_id>/suspend", methods=["PATCH"])
@super_admin_required
def suspend_hospital(hospital_id: int):
    hospital = Hospital.query.get(hospital_id)
    if not hospital or hospital.is_deleted:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    data = request.get_json(silent=True) or {}
    reason = clean_str(data.get("reason"), 500) or "Suspended by Super Admin."
    hospital.status = "suspended"
    hospital.suspension_reason = reason

    record_audit(
        action="hospital.suspended",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
        metadata={"reason": reason},
    )
    db.session.commit()
    _notify_hospital_admins(
        hospital,
        "Hospital Suspended",
        f"{hospital.name} has been suspended. Reason: {reason}",
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Hospital suspended.", "hospital": hospital.to_dict()}), 200


@superadmin_bp.route("/hospitals/<int:hospital_id>/activate", methods=["PATCH"])
@super_admin_required
def activate_hospital(hospital_id: int):
    hospital = Hospital.query.get(hospital_id)
    if not hospital or hospital.is_deleted:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    hospital.status = "active"
    hospital.suspension_reason = None
    record_audit(
        action="hospital.reactivated",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
    )
    db.session.commit()
    _notify_hospital_admins(
        hospital,
        "Hospital Reactivated",
        f"{hospital.name} has been reactivated and restored to Active status.",
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Hospital reactivated.", "hospital": hospital.to_dict()}), 200


@superadmin_bp.route("/hospitals/<int:hospital_id>", methods=["DELETE"])
@superadmin_bp.route("/hospitals/<int:hospital_id>/archive", methods=["PATCH"])
@super_admin_required
def archive_hospital(hospital_id: int):
    """Protected archival/deactivation process (never hard-deletes clinical records)."""
    hospital = Hospital.query.get(hospital_id)
    if not hospital:
        return jsonify({"success": False, "message": "Hospital not found."}), 404

    data = request.get_json(silent=True) or {}
    if not data.get("confirm_archive", True):
        return jsonify({"success": False, "message": "Archival confirmation flag required."}), 400

    hospital.status = "archived"
    hospital.is_deleted = True
    hospital.archived_at = datetime.utcnow()

    record_audit(
        action="hospital.archived",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Hospital safely archived and deactivated."}), 200


# ---------------- HOSPITAL ADMIN MANAGEMENT ----------------


@superadmin_bp.route("/admins", methods=["GET"])
@super_admin_required
def list_hospital_admins():
    query = HospitalAdmin.query.join(User, HospitalAdmin.user_id == User.id)
    hospital_id = request.args.get("hospital_id")
    if hospital_id:
        query = query.filter(HospitalAdmin.hospital_id == int(hospital_id))
    search = clean_str(request.args.get("search"), 150)
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(User.full_name.ilike(like), User.email.ilike(like)))
    query = query.order_by(HospitalAdmin.created_at.desc())
    result = paginate_query(query, lambda a: a.to_dict())
    return jsonify({"success": True, **result}), 200


@superadmin_bp.route("/admins", methods=["POST"])
@super_admin_required
def create_hospital_admin():
    data = request.get_json(silent=True) or {}
    hospital_id = data.get("hospital_id")
    full_name = clean_str(data.get("full_name"), 150)
    email = clean_str(data.get("email"), 150).lower()
    mobile = normalize_mobile(data.get("mobile", ""))
    password = data.get("password", "")
    designation = clean_str(data.get("designation"), 100) or "Hospital Administrator"

    if not hospital_id or not full_name or not is_valid_email(email) or not is_valid_mobile(mobile):
        return jsonify({"success": False, "message": "Valid hospital_id, full_name, email, and mobile are required."}), 400

    pw_ok, pw_err = validate_password_strength(password)
    if not pw_ok:
        return jsonify({"success": False, "message": pw_err}), 400

    hospital = Hospital.query.filter_by(id=hospital_id, is_deleted=False).first()
    if not hospital:
        return jsonify({"success": False, "message": "Assigned hospital not found."}), 404

    if User.query.filter_by(email=email).first() or User.query.filter_by(mobile=mobile).first():
        return jsonify({"success": False, "message": "User with this email or mobile already exists."}), 409

    user = User(
        full_name=full_name,
        email=email,
        mobile=mobile,
        role=ROLE_HOSPITAL_ADMIN,
        status="active",
        is_verified=True,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    admin = HospitalAdmin(
        user_id=user.id,
        hospital_id=hospital.id,
        designation=designation,
        is_primary=bool(data.get("is_primary", False)),
        status="active",
        assigned_by=g.current_user.id,
    )
    db.session.add(admin)
    record_audit(
        action="hospital_admin.created",
        target_type="hospital_admin",
        target_id=user.id,
        actor_user=g.current_user,
        hospital_id=hospital.id,
        metadata={"email": email, "hospital_id": hospital.id},
    )
    db.session.commit()
    return jsonify({"success": True, "admin": admin.to_dict()}), 201


@superadmin_bp.route("/admins/<int:admin_id>", methods=["PUT"])
@super_admin_required
def update_hospital_admin(admin_id: int):
    admin = HospitalAdmin.query.get(admin_id)
    if not admin:
        return jsonify({"success": False, "message": "Hospital administrator not found."}), 404

    data = request.get_json(silent=True) or {}
    if "full_name" in data and admin.user:
        admin.user.full_name = clean_str(data["full_name"], 150)
    if "mobile" in data and admin.user:
        mobile = normalize_mobile(data["mobile"])
        if not is_valid_mobile(mobile):
            return jsonify({"success": False, "message": "Invalid mobile number."}), 400
        admin.user.mobile = mobile
    if "hospital_id" in data:
        hosp = Hospital.query.filter_by(id=data["hospital_id"], is_deleted=False).first()
        if not hosp:
            return jsonify({"success": False, "message": "Target hospital not found."}), 404
        admin.hospital_id = hosp.id
    if "designation" in data:
        admin.designation = clean_str(data["designation"], 100)
    if "status" in data and data["status"] in ("active", "inactive"):
        admin.status = data["status"]
        if admin.user:
            admin.user.status = "active" if data["status"] == "active" else "inactive"

    record_audit(
        action="hospital_admin.updated",
        target_type="hospital_admin",
        target_id=admin.id,
        actor_user=g.current_user,
        hospital_id=admin.hospital_id,
    )
    db.session.commit()
    return jsonify({"success": True, "admin": admin.to_dict()}), 200


@superadmin_bp.route("/admins/<int:admin_id>/status", methods=["PATCH"])
@super_admin_required
def toggle_hospital_admin_status(admin_id: int):
    admin = HospitalAdmin.query.get(admin_id)
    if not admin:
        return jsonify({"success": False, "message": "Hospital administrator not found."}), 404
    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 20).lower()
    if new_status not in ("active", "inactive"):
        return jsonify({"success": False, "message": "Status must be 'active' or 'inactive'."}), 400
    admin.status = new_status
    if admin.user:
        admin.user.status = new_status
    record_audit(
        action=f"hospital_admin.{new_status}",
        target_type="hospital_admin",
        target_id=admin.id,
        actor_user=g.current_user,
        hospital_id=admin.hospital_id,
    )
    db.session.commit()
    return jsonify({"success": True, "admin": admin.to_dict()}), 200


# ---------------- GLOBAL DOCTOR & PATIENT & APPOINTMENT & EMERGENCY MONITORING ----------------


@superadmin_bp.route("/doctors", methods=["GET"])
@super_admin_required
def list_global_doctors():
    query = Doctor.query
    hospital_id = request.args.get("hospital_id")
    department_id = request.args.get("department_id")
    search = clean_str(request.args.get("search"), 150)
    if hospital_id:
        query = query.filter_by(hospital_id=int(hospital_id))
    if department_id:
        query = query.filter_by(department_id=int(department_id))
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(Doctor.doctor_name.ilike(like), Doctor.specialization.ilike(like)))
    query = query.order_by(Doctor.created_at.desc())
    result = paginate_query(query, lambda d: d.to_dict())
    return jsonify({"success": True, **result}), 200


@superadmin_bp.route("/doctors/<int:doctor_id>/status", methods=["PATCH"])
@super_admin_required
def update_global_doctor_status(doctor_id: int):
    doctor = Doctor.query.get(doctor_id)
    if not doctor:
        return jsonify({"success": False, "message": "Doctor not found."}), 404
    data = request.get_json(silent=True) or {}
    if "status" in data and data["status"] in ("active", "inactive"):
        doctor.status = data["status"]
        if doctor.user:
            doctor.user.status = data["status"]
    if "verification_status" in data and data["verification_status"] in ("pending", "verified", "flagged"):
        doctor.verification_status = data["verification_status"]
    record_audit(
        action="doctor.governance_updated",
        target_type="doctor",
        target_id=doctor.id,
        actor_user=g.current_user,
        hospital_id=doctor.hospital_id,
        metadata={"status": doctor.status, "verification_status": doctor.verification_status},
    )
    db.session.commit()
    return jsonify({"success": True, "doctor": doctor.to_dict()}), 200


@superadmin_bp.route("/patients", methods=["GET"])
@super_admin_required
def list_global_patients():
    """List patients across hospitals WITHOUT exposing sensitive clinical/medical fields."""
    query = Patient.query.join(User, Patient.user_id == User.id)
    status = clean_str(request.args.get("status"), 20).lower()
    if status:
        query = query.filter(Patient.status == status)
    search = clean_str(request.args.get("search"), 150)
    if search:
        like = f"%{search}%"
        query = query.filter(db.or_(User.full_name.ilike(like), User.email.ilike(like), User.mobile.ilike(like)))
    query = query.order_by(Patient.created_at.desc())
    result = paginate_query(query, lambda p: p.to_dict(include_clinical=False, include_contact=False))
    return jsonify({"success": True, **result}), 200


@superadmin_bp.route("/patients/<int:patient_id>/status", methods=["PATCH"])
@super_admin_required
def update_patient_account_status(patient_id: int):
    patient = Patient.query.get(patient_id)
    if not patient:
        return jsonify({"success": False, "message": "Patient not found."}), 404
    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 20).lower()
    if new_status not in ("active", "suspended"):
        return jsonify({"success": False, "message": "Status must be 'active' or 'suspended'."}), 400
    patient.status = new_status
    if patient.user:
        patient.user.status = new_status
    record_audit(
        action=f"patient.account_{new_status}",
        target_type="patient",
        target_id=patient.id,
        actor_user=g.current_user,
    )
    db.session.commit()
    return jsonify({"success": True, "patient": patient.to_dict(include_clinical=False, include_contact=False)}), 200


@superadmin_bp.route("/appointments", methods=["GET"])
@super_admin_required
def list_global_appointments():
    query = Appointment.query
    for param, col in (
        ("hospital_id", Appointment.hospital_id),
        ("doctor_id", Appointment.doctor_id),
        ("patient_id", Appointment.patient_id),
        ("status", Appointment.status),
    ):
        val = request.args.get(param)
        if val:
            query = query.filter(col == (int(val) if param.endswith("_id") else val.lower()))
    apt_date = parse_iso_date(request.args.get("date"))
    if apt_date:
        query = query.filter(Appointment.appointment_date == apt_date)

    query = query.order_by(Appointment.appointment_date.desc(), Appointment.created_at.desc())
    result = paginate_query(query, lambda a: a.to_dict(include_clinical=False))
    return jsonify({"success": True, **result}), 200


@superadmin_bp.route("/emergencies", methods=["GET"])
@super_admin_required
def list_global_emergencies():
    query = EmergencyRequest.query
    hospital_id = request.args.get("hospital_id")
    status = clean_str(request.args.get("status"), 30).lower()
    priority = clean_str(request.args.get("priority"), 20).lower()
    if hospital_id:
        query = query.filter_by(hospital_id=int(hospital_id))
    if status:
        query = query.filter_by(status=status)
    if priority:
        query = query.filter_by(priority_level=priority)
    query = query.order_by(EmergencyRequest.created_at.desc())
    result = paginate_query(query, lambda e: e.to_dict())
    return jsonify({"success": True, **result}), 200


# ---------------- PLATFORM SETTINGS & AUDIT LOGS ----------------


@superadmin_bp.route("/settings", methods=["GET"])
@super_admin_required
def get_platform_settings():
    settings = PlatformSetting.query.order_by(PlatformSetting.category, PlatformSetting.setting_key).all()
    return jsonify({"success": True, "settings": [s.to_dict() for s in settings]}), 200


@superadmin_bp.route("/settings", methods=["PUT"])
@super_admin_required
def update_platform_settings():
    data = request.get_json(silent=True) or {}
    updates = data.get("settings")
    if isinstance(updates, dict):
        items = [{"setting_key": k, "setting_value": v} for k, v in updates.items()]
    elif isinstance(updates, list):
        items = updates
    else:
        return jsonify({"success": False, "message": "Provide 'settings' as a list or key/value object."}), 400

    for item in items:
        key = clean_str(item.get("setting_key"), 100)
        if not key:
            continue
        setting = PlatformSetting.query.filter_by(setting_key=key).first()
        if not setting:
            setting = PlatformSetting(
                setting_key=key,
                category=clean_str(item.get("category"), 50) or "system",
                description=clean_str(item.get("description"), 500) or None,
            )
            db.session.add(setting)
        setting.setting_value = str(item.get("setting_value", ""))
        setting.updated_by = g.current_user.id

    record_audit(
        action="platform.settings_updated",
        target_type="platform_settings",
        actor_user=g.current_user,
        metadata={"keys": [i.get("setting_key") for i in items]},
    )
    db.session.commit()
    settings = PlatformSetting.query.order_by(PlatformSetting.category, PlatformSetting.setting_key).all()
    return jsonify({"success": True, "settings": [s.to_dict() for s in settings]}), 200


@superadmin_bp.route("/audit-logs", methods=["GET"])
@super_admin_required
def list_audit_logs():
    query = AuditLog.query
    action = clean_str(request.args.get("action"), 120)
    actor_role = clean_str(request.args.get("actor_role"), 30)
    hospital_id = request.args.get("hospital_id")
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    if actor_role:
        query = query.filter_by(actor_role=actor_role)
    if hospital_id:
        query = query.filter_by(hospital_id=int(hospital_id))
    query = query.order_by(AuditLog.created_at.desc())
    result = paginate_query(query, lambda l: l.to_dict(), default_per_page=25)
    return jsonify({"success": True, **result}), 200
