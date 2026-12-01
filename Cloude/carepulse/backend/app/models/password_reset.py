from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from app import db

class PasswordResetToken(db.Model):
    __tablename__ = 'password_reset_tokens'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    token_hash = db.Column(db.String(255), nullable=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    user = db.relationship('User', backref=db.backref('reset_tokens', lazy=True, cascade='all, delete-orphan'))

    def set_token(self, token_str: str):
        self.token_hash = generate_password_hash(token_str)

    def check_token(self, token_str: str) -> bool:
        return check_password_hash(self.token_hash, token_str)

    def is_expired(self) -> bool:
        return datetime.utcnow() > self.expires_at or self.used
