from datetime import datetime

from app.extensions import db


class DoctorAvailability(db.Model):
    __tablename__ = "doctor_availabilities"
    __table_args__ = (
        db.UniqueConstraint("doctor_id", "day_of_week", "start_time", name="uq_doctor_day_start"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    doctor_id = db.Column(
        db.Integer, db.ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    day_of_week = db.Column(db.String(10), nullable=False)  # Mon, Tue, Wed, Thu, Fri, Sat, Sun
    start_time = db.Column(db.String(10), nullable=False)   # HH:MM (24h)
    end_time = db.Column(db.String(10), nullable=False)     # HH:MM (24h)
    slot_duration_minutes = db.Column(db.Integer, nullable=False, default=30)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    doctor = db.relationship("Doctor", back_populates="availabilities")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "doctor_id": self.doctor_id,
            "hospital_id": self.hospital_id,
            "day_of_week": self.day_of_week,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "slot_duration_minutes": self.slot_duration_minutes,
            "is_active": self.is_active,
        }
