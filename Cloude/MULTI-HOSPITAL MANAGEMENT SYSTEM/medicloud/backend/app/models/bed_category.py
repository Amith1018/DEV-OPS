from datetime import datetime

from app.extensions import db


class BedCategory(db.Model):
    __tablename__ = "bed_categories"
    __table_args__ = (
        db.UniqueConstraint("hospital_id", "code", name="uq_bed_category_hospital_code"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = db.Column(db.String(100), nullable=False)
    code = db.Column(db.String(40), nullable=False)
    description = db.Column(db.Text, nullable=True)
    is_icu = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    hospital = db.relationship("Hospital", back_populates="bed_categories")
    availability = db.relationship(
        "BedAvailability", back_populates="category", uselist=False, cascade="all, delete-orphan"
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "hospital_id": self.hospital_id,
            "name": self.name,
            "code": self.code,
            "description": self.description,
            "is_icu": self.is_icu,
            "availability": self.availability.to_dict() if self.availability else None,
        }
