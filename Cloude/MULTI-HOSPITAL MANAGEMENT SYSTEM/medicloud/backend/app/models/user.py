from datetime import datetime
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    full_name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    mobile = db.Column(db.String(20), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default="patient", index=True)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    is_verified = db.Column(db.Boolean, nullable=False, default=True)
    welcome_email_sent = db.Column(db.Boolean, nullable=False, default=False)
    last_login_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    hospital_admin_profile = db.relationship(
        "HospitalAdmin",
        back_populates="user",
        uselist=False,
        foreign_keys="HospitalAdmin.user_id",
        cascade="all, delete-orphan",
    )
    doctor_profile = db.relationship(
        "Doctor",
        back_populates="user",
        uselist=False,
        foreign_keys="Doctor.user_id",
        cascade="all, delete-orphan",
    )
    patient_profile = db.relationship(
        "Patient",
        back_populates="user",
        uselist=False,
        foreign_keys="Patient.user_id",
        cascade="all, delete-orphan",
    )

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def get_hospital_id(self) -> int | None:
        if self.role == "hospital_admin" and self.hospital_admin_profile:
            return self.hospital_admin_profile.hospital_id
        if self.role == "doctor" and self.doctor_profile:
            return self.doctor_profile.hospital_id
        if self.role == "patient" and self.patient_profile:
            return self.patient_profile.primary_hospital_id
        return None

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "mobile": self.mobile,
            "role": self.role,
            "status": self.status,
            "is_verified": self.is_verified,
            "welcome_email_sent": self.welcome_email_sent,
            "hospital_id": self.get_hospital_id(),
            "last_login_at": self.last_login_at.isoformat() if self.last_login_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
