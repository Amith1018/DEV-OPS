from datetime import date, datetime

from app.extensions import db
from app.models import Appointment, AppointmentSlot, Doctor, Hospital
from app.services.audit_service import record_audit
from app.services.email_service import (
    send_appointment_confirmation_email,
    send_appointment_status_email,
)
from app.services.notification_service import create_notification
from app.utils.security import generate_code

VALID_STATUSES = {"pending", "confirmed", "rejected", "cancelled", "completed"}
ALLOWED_TRANSITIONS = {
    "pending": {"confirmed", "rejected", "cancelled"},
    "confirmed": {"completed", "cancelled"},
    "rejected": set(),
    "cancelled": set(),
    "completed": set(),
}


def book_appointment(
    patient,
    hospital_id: int,
    doctor_id: int,
    appointment_date: date,
    appointment_time: str,
    department_id: int | None = None,
    reason: str | None = None,
    actor_user=None,
) -> tuple[Appointment, bool]:
    hospital = Hospital.query.filter_by(id=hospital_id, is_deleted=False).first()
    if not hospital or hospital.status != "active":
        raise ValueError("Selected hospital is not active or unavailable for booking.")

    doctor = Doctor.query.filter_by(id=doctor_id, hospital_id=hospital.id, status="active").first()
    if not doctor:
        raise ValueError("Selected doctor is not active at this hospital.")

    if department_id and doctor.department_id and int(department_id) != int(doctor.department_id):
        raise ValueError("Selected doctor does not belong to the chosen department.")

    if appointment_date < date.today():
        raise ValueError("Appointment date cannot be in the past.")

    # Check if slot exists and is blocked or already booked
    slot = AppointmentSlot.query.filter_by(
        doctor_id=doctor.id,
        slot_date=appointment_date,
        start_time=appointment_time,
    ).first()
    if slot and (slot.is_blocked or slot.is_booked):
        raise FileExistsError("Selected time slot is no longer available.")

    # Check active conflicting booking
    conflict = Appointment.query.filter(
        Appointment.doctor_id == doctor.id,
        Appointment.appointment_date == appointment_date,
        Appointment.appointment_time == appointment_time,
        Appointment.status.notin_(["cancelled", "rejected"]),
    ).first()
    if conflict:
        raise FileExistsError("This time slot is already booked with the selected doctor.")

    code = generate_code(f"MC-{appointment_date.strftime('%Y%m%d')}")
    while Appointment.query.filter_by(appointment_code=code).first():
        code = generate_code(f"MC-{appointment_date.strftime('%Y%m%d')}")

    if slot:
        slot.is_booked = True

    appointment = Appointment(
        appointment_code=code,
        hospital_id=hospital.id,
        department_id=department_id or doctor.department_id,
        doctor_id=doctor.id,
        patient_id=patient.id,
        slot_id=slot.id if slot else None,
        appointment_date=appointment_date,
        appointment_time=appointment_time,
        reason=reason,
        status="pending",
    )
    db.session.add(appointment)
    db.session.flush()

    # In-app notifications for patient, doctor, and hospital admin
    patient_name = patient.user.full_name if patient.user else "Patient"
    create_notification(
        title="Appointment Booked",
        message=f"Appointment {code} with {doctor.doctor_name} at {hospital.name} on {appointment_date} {appointment_time}.",
        notification_type="booking",
        recipient_role="patient",
        user_id=patient.user_id,
        hospital_id=hospital.id,
        related_appointment_id=appointment.id,
    )
    create_notification(
        title="New Appointment Request",
        message=f"{patient_name} requested an appointment ({code}) on {appointment_date} at {appointment_time}.",
        notification_type="booking",
        recipient_role="doctor",
        user_id=doctor.user_id,
        hospital_id=hospital.id,
        related_appointment_id=appointment.id,
    )
    create_notification(
        title="Hospital Appointment Created",
        message=f"New appointment {code} booked with {doctor.doctor_name}.",
        notification_type="booking",
        recipient_role="hospital_admin",
        hospital_id=hospital.id,
        related_appointment_id=appointment.id,
    )

    record_audit(
        action="appointment.booked",
        target_type="appointment",
        target_id=appointment.id,
        actor_user=actor_user or patient.user,
        hospital_id=hospital.id,
        metadata={"appointment_code": code, "doctor_id": doctor.id},
    )
    db.session.commit()

    email_ok, _ = send_appointment_confirmation_email(appointment)
    if email_ok:
        appointment.confirmation_email_sent = True
        appointment.last_notified_status = "pending"
        db.session.commit()

    return appointment, email_ok


def transition_appointment_status(
    appointment: Appointment,
    new_status: str,
    actor_user,
    reason: str | None = None,
    clinical_notes: str | None = None,
) -> tuple[Appointment, bool]:
    normalized = str(new_status or "").strip().lower()
    if normalized not in VALID_STATUSES:
        raise ValueError(f"Unsupported appointment status '{new_status}'.")

    current_status = appointment.status.lower()
    if normalized == current_status:
        if clinical_notes is not None and actor_user.role == "doctor":
            appointment.clinical_notes = clinical_notes
            db.session.commit()
        return appointment, False

    if normalized not in ALLOWED_TRANSITIONS.get(current_status, set()):
        raise ValueError(
            f"Cannot transition appointment from '{current_status}' to '{normalized}'."
        )

    appointment.status = normalized
    if reason is not None:
        appointment.status_reason = reason
    if normalized == "cancelled":
        appointment.cancelled_by_role = actor_user.role
    if clinical_notes is not None and actor_user.role == "doctor":
        appointment.clinical_notes = clinical_notes
    appointment.updated_at = datetime.utcnow()

    # Release slot when cancelled or rejected
    if normalized in ("cancelled", "rejected") and appointment.slot:
        appointment.slot.is_booked = False

    create_notification(
        title=f"Appointment {normalized.title()}",
        message=f"Your appointment {appointment.appointment_code} is now {normalized}.",
        notification_type="status_update" if normalized != "cancelled" else "cancellation",
        recipient_role="patient",
        user_id=appointment.patient.user_id if appointment.patient else None,
        hospital_id=appointment.hospital_id,
        related_appointment_id=appointment.id,
    )

    record_audit(
        action=f"appointment.{normalized}",
        target_type="appointment",
        target_id=appointment.id,
        actor_user=actor_user,
        hospital_id=appointment.hospital_id,
        metadata={"previous_status": current_status, "new_status": normalized},
    )
    db.session.commit()

    email_sent = False
    if appointment.last_notified_status != normalized:
        email_ok, _ = send_appointment_status_email(appointment, reason=reason)
        if email_ok:
            appointment.last_notified_status = normalized
            db.session.commit()
            email_sent = True

    return appointment, email_sent
