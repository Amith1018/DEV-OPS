from datetime import datetime

from app.extensions import db


class AppointmentSlot(db.Model):
    __tablename__ = "appointment_slots"
    __table_args__ = (
        db.UniqueConstraint("doctor_id", "slot_date", "start_time", name="uq_doctor_slot_datetime"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    doctor_id = db.Column(
        db.Integer, db.ForeignKey("doctors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    hospital_id = db.Column(
        db.Integer, db.ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True
    )
    slot_date = db.Column(db.Date, nullable=False, index=True)
    start_time = db.Column(db.String(20), nullable=False)
    end_time = db.Column(db.String(20), nullable=False)
    is_booked = db.Column(db.Boolean, nullable=False, default=False)
    is_blocked = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    doctor = db.relationship("Doctor", back_populates="slots")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "doctor_id": self.doctor_id,
            "hospital_id": self.hospital_id,
            "slot_date": self.slot_date.isoformat() if self.slot_date else None,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "is_booked": self.is_booked,
            "is_blocked": self.is_blocked,
        }
