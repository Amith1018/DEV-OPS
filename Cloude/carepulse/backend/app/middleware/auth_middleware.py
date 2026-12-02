from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.models.user import User


def get_current_user():
    """Return the authenticated User record from JWT identity, or None."""
    identity = get_jwt_identity()
    if identity is None:
        return None
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None
    return User.query.get(user_id)


def admin_required(fn):
    """Ensure the authenticated JWT caller exists and has the 'admin' role."""

    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user or user.role != "admin":
            return jsonify({"success": False, "message": "Admin privilege required."}), 403
        return fn(*args, **kwargs)

    return wrapper
