import os

os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import text

from app.config import get_config
from app.extensions import db, jwt, migrate
from app.middleware.error_handlers import register_error_handlers
from app.utils.logging_config import configure_logging


def _check_database_connectivity() -> tuple[bool, str]:
    try:
        db.session.execute(text("SELECT 1"))
        return True, "connected"
    except Exception:
        return False, "disconnected"


def create_app(config_class=None) -> Flask:
    app = Flask(__name__)

    selected_config = config_class if config_class is not None else get_config()
    app.config.from_object(selected_config)

    if app.config.get("APP_ENV") == "production" and not app.config.get("TESTING"):
        if hasattr(selected_config, "validate_production_settings"):
            selected_config.validate_production_settings()

    configure_logging(app)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    cors_origins = app.config.get("CORS_ORIGINS") or []
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    from app.models import PlatformSetting, TokenBlocklist

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload: dict) -> bool:
        jti = jwt_payload.get("jti")
        if not jti:
            return True
        return db.session.query(TokenBlocklist.id).filter_by(jti=jti).first() is not None

    @jwt.revoked_token_loader
    def revoked_token_callback(jwt_header, jwt_payload):
        return jsonify({"success": False, "message": "Token has been revoked. Please log in again."}), 401

    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return jsonify({"success": False, "message": "Authorization header missing or invalid."}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(callback):
        return jsonify({"success": False, "message": "Invalid authentication token."}), 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({"success": False, "message": "Your session has expired. Please log in again."}), 401

    register_error_handlers(app)

    from app.routes import (
        analytics_bp,
        appointments_bp,
        audit_logs_bp,
        auth_bp,
        bed_availability_bp,
        departments_bp,
        doctor_portal_bp,
        doctors_public_bp,
        emergency_bp,
        hospital_admin_bp,
        hospitals_bp,
        notifications_bp,
        patient_bp,
        superadmin_bp,
    )

    app.register_blueprint(auth_bp, url_prefix="/api/v1/auth")
    app.register_blueprint(superadmin_bp, url_prefix="/api/v1/superadmin")
    app.register_blueprint(hospitals_bp, url_prefix="/api/v1/hospitals")
    app.register_blueprint(hospital_admin_bp, url_prefix="/api/v1/hospital")
    app.register_blueprint(doctor_portal_bp, url_prefix="/api/v1/doctor")
    app.register_blueprint(doctors_public_bp, url_prefix="/api/v1/doctors")
    app.register_blueprint(patient_bp, url_prefix="/api/v1/patient")
    app.register_blueprint(departments_bp, url_prefix="/api/v1/departments")
    app.register_blueprint(appointments_bp, url_prefix="/api/v1/appointments")
    app.register_blueprint(emergency_bp, url_prefix="/api/v1/emergency")
    app.register_blueprint(bed_availability_bp, url_prefix="/api/v1/beds")
    app.register_blueprint(notifications_bp, url_prefix="/api/v1/notifications")
    app.register_blueprint(analytics_bp, url_prefix="/api/v1/analytics")
    app.register_blueprint(audit_logs_bp, url_prefix="/api/v1/audit-logs")

    def _health_response():
        db_ok, db_status = _check_database_connectivity()
        return (
            jsonify(
                {
                    "status": "healthy" if db_ok else "unhealthy",
                    "service": "MediCloud Multi-Hospital Management API",
                    "version": "2.0.0",
                    "database": db_status,
                }
            ),
            200 if db_ok else 503,
        )

    @app.route("/health", methods=["GET"])
    @app.route("/api/v1/health", methods=["GET"])
    def health_check():
        return _health_response()

    @app.route("/api/v1/public/announcement", methods=["GET"])
    def public_announcement():
        ann = PlatformSetting.query.filter_by(setting_key="platform_announcement").first()
        maint = PlatformSetting.query.filter_by(setting_key="maintenance_mode").first()
        return (
            jsonify(
                {
                    "success": True,
                    "announcement": ann.setting_value if ann else "",
                    "maintenance_mode": bool(
                        maint and str(maint.setting_value).lower() in ("true", "1", "yes", "on")
                    ),
                }
            ),
            200,
        )

    return app
