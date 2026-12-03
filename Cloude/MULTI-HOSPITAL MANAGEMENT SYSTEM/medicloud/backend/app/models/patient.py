from datetime import datetime

from app.extensions import db


class Patient(db.Model):
    __tablename__ = "patients"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    primary_hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="SET NULL"), nullable=True, index=True
    )
    date_of_birth = db.Column(db.Date, nullable=True)
    age = db.Column(db.Integer, nullable=True)
    gender = db.Column(db.String(20), nullable=True)
    blood_group = db.Column(db.String(10), nullable=True)
    emergency_contact_name = db.Column(db.String(150), nullable=True)
    emergency_contact_phone = db.Column(db.String(30), nullable=True)
    address = db.Column(db.Text, nullable=True)
    city = db.Column(db.String(100), nullable=True)
    state = db.Column(db.String(100), nullable=True)
    medical_notes_summary = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    user = db.relationship("User", back_populates="patient_profile", foreign_keys=[user_id])
    primary_hospital = db.relationship("Hospital", foreign_keys=[primary_hospital_id])
    appointments = db.relationship("Appointment", back_populates="patient", lazy="dynamic")

    def to_dict(self, include_clinical: bool = False, include_contact: bool = True) -> dict:
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "primary_hospital_id": self.primary_hospital_id,
            "primary_hospital_name": self.primary_hospital.name if self.primary_hospital else None,
            "full_name": self.user.full_name if self.user else None,
            "email": self.user.email if self.user else None,
            "mobile": self.user.mobile if self.user else None,
            "user_status": self.user.status if self.user else None,
            "status": self.status,
            "city": self.city,
            "state": self.state,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_contact:
            data.update(
                {
                    "date_of_birth": self.date_of_birth.isoformat() if self.date_of_birth else None,
                    "age": self.age,
                    "gender": self.gender,
                    "address": self.address,
                    "emergency_contact_name": self.emergency_contact_name,
                    "emergency_contact_phone": self.emergency_contact_phone,
                }
            )
        if include_clinical:
            # Never exposed to Super Admin
            data["blood_group"] = self.blood_group
            data["medical_notes_summary"] = self.medical_notes_summary
        return data
