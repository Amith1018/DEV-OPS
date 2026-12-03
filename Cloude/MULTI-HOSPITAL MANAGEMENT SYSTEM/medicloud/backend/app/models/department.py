from datetime import datetime

from app.extensions import db


class Department(db.Model):
    __tablename__ = "departments"
    __table_args__ = (
        db.UniqueConstraint("hospital_id", "name", name="uq_department_hospital_name"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = db.Column(db.String(120), nullable=False)
    code = db.Column(db.String(30), nullable=True)
    description = db.Column(db.Text, nullable=True)
    floor_or_wing = db.Column(db.String(80), nullable=True)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    hospital = db.relationship("Hospital", back_populates="departments")
    doctors = db.relationship("Doctor", back_populates="department", lazy="dynamic")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "hospital_id": self.hospital_id,
            "hospital_name": self.hospital.name if self.hospital else None,
            "name": self.name,
            "code": self.code,
            "description": self.description,
            "floor_or_wing": self.floor_or_wing,
            "status": self.status,
            "doctors_count": self.doctors.filter_by(status="active").count(),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
