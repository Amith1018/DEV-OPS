from datetime import datetime
from app import db

class SMSLog(db.Model):
    __tablename__ = 'sms_logs'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointments.id', ondelete='SET NULL'), nullable=True)
    mobile = db.Column(db.String(20), nullable=False)
    message = db.Column(db.Text, nullable=False)
    delivery_status = db.Column(db.String(30), nullable=False)  # 'sent', 'failed', 'simulated'
    provider_message_id = db.Column(db.String(150), nullable=True)
    error_message = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'appointment_id': self.appointment_id,
            'mobile': self.mobile,
            'message': self.message,
            'delivery_status': self.delivery_status,
            'provider_message_id': self.provider_message_id,
            'error_message': self.error_message,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }
