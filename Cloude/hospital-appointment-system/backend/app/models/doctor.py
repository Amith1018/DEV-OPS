from app import db

class Doctor(db.Model):
    __tablename__ = 'doctors'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    doctor_name = db.Column(db.String(150), nullable=False)
    specialization = db.Column(db.String(100), nullable=False, index=True)
    qualification = db.Column(db.String(100), nullable=False)
    experience = db.Column(db.Integer, nullable=False)  # Years of practice
    available_days = db.Column(db.String(150), nullable=False)  # e.g., "Mon, Tue, Wed, Thu, Fri"
    consultation_fee = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='active', nullable=False)  # 'active', 'inactive'

    appointments = db.relationship('Appointment', backref='doctor', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'doctor_name': self.doctor_name,
            'specialization': self.specialization,
            'qualification': self.qualification,
            'experience': self.experience,
            'available_days': self.available_days,
            'consultation_fee': self.consultation_fee,
            'status': self.status
        }
