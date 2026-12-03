from datetime import datetime

from app.extensions import db


class Hospital(db.Model):
    __tablename__ = "hospitals"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(200), nullable=False, index=True)
    code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    registration_number = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(150), nullable=False)
    phone = db.Column(db.String(30), nullable=False)
    address = db.Column(db.Text, nullable=False)
    city = db.Column(db.String(100), nullable=False, index=True)
    state = db.Column(db.String(100), nullable=False, index=True)
    postal_code = db.Column(db.String(20), nullable=True)
    country = db.Column(db.String(80), nullable=False, default="India")
    website = db.Column(db.String(255), nullable=True)
    logo_url = db.Column(db.String(500), nullable=True)
    documents_json = db.Column(db.Text, nullable=True)
    description = db.Column(db.Text, nullable=True)
    emergency_capable = db.Column(db.Boolean, nullable=False, default=True)
    status = db.Column(db.String(20), nullable=False, default="pending", index=True)
    rejection_reason = db.Column(db.Text, nullable=True)
    suspension_reason = db.Column(db.Text, nullable=True)
    approved_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = db.Column(db.DateTime, nullable=True)
    archived_at = db.Column(db.DateTime, nullable=True)
    is_deleted = db.Column(db.Boolean, nullable=False, default=False, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    admins = db.relationship("HospitalAdmin", back_populates="hospital", lazy="dynamic")
    departments = db.relationship("Department", back_populates="hospital", lazy="dynamic")
    doctors = db.relationship("Doctor", back_populates="hospital", lazy="dynamic")
    appointments = db.relationship("Appointment", back_populates="hospital", lazy="dynamic")
    bed_categories = db.relationship("BedCategory", back_populates="hospital", lazy="dynamic")
    bed_availabilities = db.relationship("BedAvailability", back_populates="hospital", lazy="dynamic")
    emergency_requests = db.relationship("EmergencyRequest", back_populates="hospital", lazy="dynamic")

    def to_dict(self, include_stats: bool = False) -> dict:
        data = {
            "id": self.id,
            "name": self.name,
            "code": self.code,
            "registration_number": self.registration_number,
            "email": self.email,
            "phone": self.phone,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "postal_code": self.postal_code,
            "country": self.country,
            "website": self.website,
            "logo_url": self.logo_url,
            "documents_json": self.documents_json,
            "description": self.description,
            "emergency_capable": self.emergency_capable,
            "status": self.status,
            "rejection_reason": self.rejection_reason,
            "suspension_reason": self.suspension_reason,
            "approved_at": self.approved_at.isoformat() if self.approved_at else None,
            "archived_at": self.archived_at.isoformat() if self.archived_at else None,
            "is_deleted": self.is_deleted,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_stats:
            beds = self.bed_availabilities.all()
            data["total_beds"] = sum(b.total_beds for b in beds)
            data["occupied_beds"] = sum(b.occupied_beds for b in beds)
            data["reserved_beds"] = sum(b.reserved_beds for b in beds)
            data["available_beds"] = sum(b.available_beds for b in beds)
            data["doctors_count"] = self.doctors.filter_by(status="active").count()
            data["departments_count"] = self.departments.filter_by(status="active").count()
        return data
