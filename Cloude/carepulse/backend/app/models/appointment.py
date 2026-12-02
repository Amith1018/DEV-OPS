from datetime import datetime
from app import db

class Appointment(db.Model):
    __tablename__ = 'appointments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    appointment_code = db.Column(db.String(50), unique=True, nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id', ondelete='RESTRICT'), nullable=False)
    appointment_date = db.Column(db.Date, nullable=False)
    appointment_time = db.Column(db.String(20), nullable=False)
    reason = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(30), default='pending', nullable=False)  # pending, confirmed, cancelled, completed
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    sms_logs = db.relationship('SMSLog', backref='appointment', lazy=True, cascade='all, delete-orphan')
    notifications = db.relationship('Notification', backref='appointment', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'appointment_code': self.appointment_code,
            'user_id': self.user_id,
            'patient_name': self.patient.full_name if self.patient else None,
            'patient_email': self.patient.email if self.patient else None,
            'patient_mobile': self.patient.mobile if self.patient else None,
            'doctor_id': self.doctor_id,
            'doctor_name': self.doctor.doctor_name if self.doctor else None,
            'doctor_specialization': self.doctor.specialization if self.doctor else None,
            'consultation_fee': self.doctor.consultation_fee if self.doctor else None,
            'appointment_date': self.appointment_date.strftime('%Y-%m-%d') if self.appointment_date else None,
            'appointment_time': self.appointment_time,
            'reason': self.reason,
            'status': self.status,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }
