from datetime import datetime

from app.extensions import db


class BedAvailability(db.Model):
    __tablename__ = "bed_availabilities"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category_id = db.Column(
        db.Integer,
        db.ForeignKey("bed_categories.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    total_beds = db.Column(db.Integer, nullable=False, default=0)
    occupied_beds = db.Column(db.Integer, nullable=False, default=0)
    reserved_beds = db.Column(db.Integer, nullable=False, default=0)
    available_beds = db.Column(db.Integer, nullable=False, default=0)
    updated_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    hospital = db.relationship("Hospital", back_populates="bed_availabilities")
    category = db.relationship("BedCategory", back_populates="availability")

    def recalculate_available(self) -> None:
        if self.total_beds < 0 or self.occupied_beds < 0 or self.reserved_beds < 0:
            raise ValueError("Bed counts cannot be negative.")
        if self.occupied_beds + self.reserved_beds > self.total_beds:
            raise ValueError("Occupied and reserved beds cannot exceed total bed capacity.")
        self.available_beds = self.total_beds - self.occupied_beds - self.reserved_beds

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "hospital_id": self.hospital_id,
            "hospital_name": self.hospital.name if self.hospital else None,
            "category_id": self.category_id,
            "category_name": self.category.name if self.category else None,
            "category_code": self.category.code if self.category else None,
            "is_icu": self.category.is_icu if self.category else False,
            "total_beds": self.total_beds,
            "occupied_beds": self.occupied_beds,
            "reserved_beds": self.reserved_beds,
            "available_beds": self.available_beds,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
