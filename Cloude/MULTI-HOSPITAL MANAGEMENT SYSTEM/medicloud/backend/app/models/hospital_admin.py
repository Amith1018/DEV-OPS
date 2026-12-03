from datetime import datetime

from app.extensions import db


class HospitalAdmin(db.Model):
    __tablename__ = "hospital_admins"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    designation = db.Column(db.String(100), nullable=False, default="Hospital Administrator")
    is_primary = db.Column(db.Boolean, nullable=False, default=False)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    assigned_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    user = db.relationship("User", back_populates="hospital_admin_profile", foreign_keys=[user_id])
    hospital = db.relationship("Hospital", back_populates="admins")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "hospital_id": self.hospital_id,
            "hospital_name": self.hospital.name if self.hospital else None,
            "hospital_status": self.hospital.status if self.hospital else None,
            "full_name": self.user.full_name if self.user else None,
            "email": self.user.email if self.user else None,
            "mobile": self.user.mobile if self.user else None,
            "user_status": self.user.status if self.user else None,
            "designation": self.designation,
            "is_primary": self.is_primary,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
