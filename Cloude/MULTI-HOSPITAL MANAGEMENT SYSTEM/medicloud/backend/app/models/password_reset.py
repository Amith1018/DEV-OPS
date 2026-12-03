from datetime import datetime
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db


class PasswordResetToken(db.Model):
    __tablename__ = "password_reset_tokens"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_hash = db.Column(db.String(255), nullable=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    user = db.relationship(
        "User", backref=db.backref("reset_tokens", lazy=True, cascade="all, delete-orphan")
    )

    def set_token(self, token_str: str) -> None:
        self.token_hash = generate_password_hash(token_str)

    def check_token(self, token_str: str) -> bool:
        return check_password_hash(self.token_hash, token_str)

    def is_expired(self) -> bool:
        return datetime.utcnow() > self.expires_at or self.used
