from datetime import datetime

from app.extensions import db
from app.models import Doctor, EmergencyRequest, Hospital
from app.services.audit_service import record_audit
from app.services.lambda_service import publish_platform_event
from app.services.notification_service import create_notification
from app.utils.security import generate_code

VALID_PRIORITIES = {"critical", "high", "moderate", "low"}
VALID_EMERGENCY_STATUSES = {
    "pending",
    "acknowledged",
    "dispatched",
    "admitted",
    "transferred",
    "resolved",
    "cancelled",
}


def create_emergency_request(
    hospital_id: int,
    requester_name: str,
    requester_phone: str,
    patient_name: str,
    priority_level: str = "high",
    required_bed_type: str = "ICU",
    patient_age: int | None = None,
    symptoms_summary: str | None = None,
    location_address: str | None = None,
    patient=None,
    actor_user=None,
) -> EmergencyRequest:
    hospital = Hospital.query.filter_by(id=hospital_id, is_deleted=False).first()
    if not hospital or hospital.status != "active":
        raise ValueError("Target hospital is not active.")
    if not hospital.emergency_capable:
        raise ValueError("Target hospital does not accept emergency admissions.")

    prio = str(priority_level or "high").strip().lower()
    if prio not in VALID_PRIORITIES:
        raise ValueError("Invalid emergency priority level.")

    code = generate_code("EMG")
    while EmergencyRequest.query.filter_by(request_code=code).first():
        code = generate_code("EMG")

    req = EmergencyRequest(
        request_code=code,
        hospital_id=hospital.id,
        patient_id=patient.id if patient else None,
        requester_user_id=actor_user.id if actor_user else None,
        requester_name=requester_name,
        requester_phone=requester_phone,
        patient_name=patient_name,
        patient_age=patient_age,
        priority_level=prio,
        required_bed_type=required_bed_type or "ICU",
        symptoms_summary=symptoms_summary,
        location_address=location_address,
        status="pending",
    )
    db.session.add(req)
    db.session.flush()

    create_notification(
        title=f"Emergency Request ({prio.upper()})",
        message=f"Emergency {code} for {patient_name} ({required_bed_type}) routed to {hospital.name}.",
        notification_type="emergency",
        recipient_role="hospital_admin",
        hospital_id=hospital.id,
        related_emergency_id=req.id,
    )
    create_notification(
        title=f"Network Emergency Alert ({prio.upper()})",
        message=f"Emergency {code} submitted to {hospital.name}.",
        notification_type="emergency",
        recipient_role="super_admin",
        hospital_id=hospital.id,
        related_emergency_id=req.id,
    )

    record_audit(
        action="emergency.created",
        target_type="emergency_request",
        target_id=req.id,
        actor_user=actor_user,
        hospital_id=hospital.id,
        metadata={"request_code": code, "priority_level": prio},
    )
    db.session.commit()

    publish_platform_event(
        "EmergencyRequestCreated",
        {
            "request_code": code,
            "hospital_id": hospital.id,
            "hospital_name": hospital.name,
            "priority_level": prio,
            "required_bed_type": req.required_bed_type,
        },
    )
    return req


def update_emergency_status(
    emergency_req: EmergencyRequest,
    new_status: str,
    actor_user,
    assigned_doctor_id: int | None = None,
    response_notes: str | None = None,
) -> EmergencyRequest:
    normalized = str(new_status or "").strip().lower()
    if normalized not in VALID_EMERGENCY_STATUSES:
        raise ValueError("Invalid emergency status.")

    if assigned_doctor_id is not None:
        doctor = Doctor.query.filter_by(
            id=assigned_doctor_id, hospital_id=emergency_req.hospital_id, status="active"
        ).first()
        if not doctor:
            raise ValueError("Assigned doctor must belong to the same hospital and be active.")
        emergency_req.assigned_doctor_id = doctor.id
        create_notification(
            title="Emergency Assignment",
            message=f"You have been assigned to emergency case {emergency_req.request_code}.",
            notification_type="emergency",
            recipient_role="doctor",
            user_id=doctor.user_id,
            hospital_id=emergency_req.hospital_id,
            related_emergency_id=emergency_req.id,
        )

    emergency_req.status = normalized
    if response_notes is not None:
        emergency_req.response_notes = response_notes
    if normalized == "acknowledged" and not emergency_req.acknowledged_at:
        emergency_req.acknowledged_at = datetime.utcnow()
    if normalized in ("resolved", "admitted", "cancelled") and not emergency_req.resolved_at:
        emergency_req.resolved_at = datetime.utcnow()

    if emergency_req.requester_user_id:
        create_notification(
            title=f"Emergency Update: {normalized.title()}",
            message=f"Emergency request {emergency_req.request_code} status is now {normalized}.",
            notification_type="emergency",
            recipient_role="patient",
            user_id=emergency_req.requester_user_id,
            hospital_id=emergency_req.hospital_id,
            related_emergency_id=emergency_req.id,
        )

    record_audit(
        action=f"emergency.{normalized}",
        target_type="emergency_request",
        target_id=emergency_req.id,
        actor_user=actor_user,
        hospital_id=emergency_req.hospital_id,
        metadata={"status": normalized, "assigned_doctor_id": emergency_req.assigned_doctor_id},
    )
    db.session.commit()
    return emergency_req
