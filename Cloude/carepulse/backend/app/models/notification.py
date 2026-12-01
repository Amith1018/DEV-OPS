from datetime import datetime
from app import db

class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    notification_type = db.Column(db.String(50), nullable=False, default='booking')  # 'booking', 'cancellation', 'status_update', 'general'
    related_appointment_id = db.Column(db.Integer, db.ForeignKey('appointments.id', ondelete='CASCADE'), nullable=True)
    recipient_role = db.Column(db.String(20), nullable=False, default='admin')  # 'admin', 'user'
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=True)  # recipient user if user notification
    is_read = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    def to_dict(self):
        apt = self.appointment
        
        # Calculate human-readable time ago
        diff = datetime.utcnow() - self.created_at
        seconds = diff.total_seconds()
        if seconds < 60:
            time_ago = "Just now"
        elif seconds < 3600:
            time_ago = f"{int(seconds // 60)}m ago"
        elif seconds < 86400:
            time_ago = f"{int(seconds // 3600)}h ago"
        else:
            time_ago = f"{int(seconds // 86400)}d ago"

        return {
            'id': self.id,
            'title': self.title,
            'message': self.message,
            'notification_type': self.notification_type,
            'related_appointment_id': self.related_appointment_id,
            'appointment_code': apt.appointment_code if apt else None,
            'patient_name': apt.patient.full_name if apt and apt.patient else None,
            'patient_mobile': apt.patient.mobile if apt and apt.patient else None,
            'patient_email': apt.patient.email if apt and apt.patient else None,
            'doctor_name': apt.doctor.doctor_name if apt and apt.doctor else None,
            'department': apt.doctor.specialization if apt and apt.doctor else None,
            'appointment_date': apt.appointment_date.strftime('%Y-%m-%d') if apt and apt.appointment_date else None,
            'appointment_time': apt.appointment_time if apt else None,
            'appointment_status': apt.status if apt else None,
            'recipient_role': self.recipient_role,
            'user_id': self.user_id,
            'is_read': self.is_read,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'time_ago': time_ago
        }
