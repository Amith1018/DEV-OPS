from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash, check_password_hash
from app import db

class EmailOTP(db.Model):
    __tablename__ = 'email_otps'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    email = db.Column(db.String(150), nullable=False, index=True)
    otp_hash = db.Column(db.String(255), nullable=False)
    purpose = db.Column(db.String(50), default='registration', nullable=False)
    payload_data = db.Column(db.Text, nullable=True)  # JSON-encoded temporary registration data
    attempts = db.Column(db.Integer, default=0, nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    resend_available_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    def set_otp(self, otp_code: str):
        self.otp_hash = generate_password_hash(otp_code)

    def check_otp(self, otp_code: str) -> bool:
        return check_password_hash(self.otp_hash, otp_code)

    def is_expired(self) -> bool:
        return datetime.utcnow() > self.expires_at

    def can_resend(self) -> bool:
        return datetime.utcnow() >= self.resend_available_at
