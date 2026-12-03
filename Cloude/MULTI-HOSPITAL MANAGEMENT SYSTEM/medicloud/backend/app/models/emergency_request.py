from datetime import datetime

from app.extensions import db


class EmergencyRequest(db.Model):
    __tablename__ = "emergency_requests"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    request_code = db.Column(db.String(50), unique=True, nullable=False, index=True)
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    patient_id = db.Column(
        db.Integer, db.ForeignKey("patients.id", ondelete="SET NULL"), nullable=True, index=True
    )
    requester_user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    requester_name = db.Column(db.String(150), nullable=False)
    requester_phone = db.Column(db.String(30), nullable=False)
    patient_name = db.Column(db.String(150), nullable=False)
    patient_age = db.Column(db.Integer, nullable=True)
    priority_level = db.Column(db.String(20), nullable=False, default="high", index=True)
    required_bed_type = db.Column(db.String(40), nullable=False, default="ICU")
    symptoms_summary = db.Column(db.Text, nullable=True)
    location_address = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(30), nullable=False, default="pending", index=True)
    assigned_doctor_id = db.Column(
        db.Integer, db.ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True
    )
    response_notes = db.Column(db.Text, nullable=True)
    acknowledged_at = db.Column(db.DateTime, nullable=True)
    resolved_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    hospital = db.relationship("Hospital", back_populates="emergency_requests")
    patient = db.relationship("Patient")
    assigned_doctor = db.relationship("Doctor")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "request_code": self.request_code,
            "hospital_id": self.hospital_id,
            "hospital_name": self.hospital.name if self.hospital else None,
            "hospital_city": self.hospital.city if self.hospital else None,
            "patient_id": self.patient_id,
            "requester_name": self.requester_name,
            "requester_phone": self.requester_phone,
            "patient_name": self.patient_name,
            "patient_age": self.patient_age,
            "priority_level": self.priority_level,
            "required_bed_type": self.required_bed_type,
            "symptoms_summary": self.symptoms_summary,
            "location_address": self.location_address,
            "status": self.status,
            "assigned_doctor_id": self.assigned_doctor_id,
            "assigned_doctor_name": self.assigned_doctor.doctor_name if self.assigned_doctor else None,
            "response_notes": self.response_notes,
            "acknowledged_at": self.acknowledged_at.isoformat() if self.acknowledged_at else None,
            "resolved_at": self.resolved_at.isoformat() if self.resolved_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
