from datetime import datetime

from app.extensions import db


class Appointment(db.Model):
    __tablename__ = "appointments"
    __table_args__ = (
        db.Index("ix_appointments_doctor_date_time", "doctor_id", "appointment_date", "appointment_time"),
        db.Index("ix_appointments_hospital_status", "hospital_id", "status"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    appointment_code = db.Column(db.String(50), unique=True, nullable=False, index=True)
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    department_id = db.Column(
        db.Integer, db.ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True
    )
    doctor_id = db.Column(
        db.Integer, db.ForeignKey("doctors.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    patient_id = db.Column(
        db.Integer, db.ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True
    )
    slot_id = db.Column(
        db.Integer, db.ForeignKey("appointment_slots.id", ondelete="SET NULL"), nullable=True
    )
    appointment_date = db.Column(db.Date, nullable=False, index=True)
    appointment_time = db.Column(db.String(20), nullable=False)
    reason = db.Column(db.Text, nullable=True)
    clinical_notes = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(30), nullable=False, default="pending", index=True)
    status_reason = db.Column(db.Text, nullable=True)
    cancelled_by_role = db.Column(db.String(30), nullable=True)
    confirmation_email_sent = db.Column(db.Boolean, nullable=False, default=False)
    last_notified_status = db.Column(db.String(30), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    hospital = db.relationship("Hospital", back_populates="appointments")
    department = db.relationship("Department")
    doctor = db.relationship("Doctor", back_populates="appointments")
    patient = db.relationship("Patient", back_populates="appointments")
    slot = db.relationship("AppointmentSlot")

    def to_dict(self, include_clinical: bool = False) -> dict:
        data = {
            "id": self.id,
            "appointment_code": self.appointment_code,
            "hospital_id": self.hospital_id,
            "hospital_name": self.hospital.name if self.hospital else None,
            "department_id": self.department_id,
            "department_name": self.department.name if self.department else None,
            "doctor_id": self.doctor_id,
            "doctor_name": self.doctor.doctor_name if self.doctor else None,
            "doctor_specialization": self.doctor.specialization if self.doctor else None,
            "consultation_fee": self.doctor.consultation_fee if self.doctor else None,
            "patient_id": self.patient_id,
            "patient_name": self.patient.user.full_name if self.patient and self.patient.user else None,
            "patient_email": self.patient.user.email if self.patient and self.patient.user else None,
            "patient_mobile": self.patient.user.mobile if self.patient and self.patient.user else None,
            "appointment_date": self.appointment_date.isoformat() if self.appointment_date else None,
            "appointment_time": self.appointment_time,
            "status": self.status,
            "status_reason": self.status_reason,
            "cancelled_by_role": self.cancelled_by_role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_clinical:
            # Excluded from Super Admin monitoring view for privacy
            data["reason"] = self.reason
            data["clinical_notes"] = self.clinical_notes
        return data
