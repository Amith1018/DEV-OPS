from datetime import datetime

from app.extensions import db


class Doctor(db.Model):
    __tablename__ = "doctors"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    department_id = db.Column(
        db.Integer, db.ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True
    )
    doctor_name = db.Column(db.String(150), nullable=False, index=True)
    specialization = db.Column(db.String(120), nullable=False, index=True)
    qualification = db.Column(db.String(150), nullable=False)
    license_number = db.Column(db.String(80), unique=True, nullable=True)
    experience_years = db.Column(db.Integer, nullable=False, default=0)
    consultation_fee = db.Column(db.Float, nullable=False, default=500.0)
    available_days = db.Column(db.String(150), nullable=False, default="Mon, Tue, Wed, Thu, Fri")
    bio = db.Column(db.Text, nullable=True)
    verification_status = db.Column(db.String(20), nullable=False, default="verified", index=True)
    availability_status = db.Column(db.String(20), nullable=False, default="available", index=True)
    complaints_count = db.Column(db.Integer, nullable=False, default=0)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    user = db.relationship("User", back_populates="doctor_profile", foreign_keys=[user_id])
    hospital = db.relationship("Hospital", back_populates="doctors")
    department = db.relationship("Department", back_populates="doctors")
    availabilities = db.relationship(
        "DoctorAvailability", back_populates="doctor", cascade="all, delete-orphan", lazy="dynamic"
    )
    slots = db.relationship(
        "AppointmentSlot", back_populates="doctor", cascade="all, delete-orphan", lazy="dynamic"
    )
    appointments = db.relationship("Appointment", back_populates="doctor", lazy="dynamic")

    def to_dict(self, include_schedule: bool = False) -> dict:
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "hospital_id": self.hospital_id,
            "hospital_name": self.hospital.name if self.hospital else None,
            "hospital_city": self.hospital.city if self.hospital else None,
            "hospital_status": self.hospital.status if self.hospital else None,
            "department_id": self.department_id,
            "department_name": self.department.name if self.department else None,
            "doctor_name": self.doctor_name,
            "email": self.user.email if self.user else None,
            "mobile": self.user.mobile if self.user else None,
            "specialization": self.specialization,
            "qualification": self.qualification,
            "license_number": self.license_number,
            "experience_years": self.experience_years,
            "consultation_fee": self.consultation_fee,
            "available_days": self.available_days,
            "bio": self.bio,
            "verification_status": self.verification_status,
            "availability_status": self.availability_status,
            "complaints_count": self.complaints_count,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_schedule:
            data["schedule"] = [
                a.to_dict() for a in self.availabilities.filter_by(is_active=True).all()
            ]
        return data
