import os

os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text

from app.config import get_config
from app.utils.logging_config import configure_logging

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()


def _check_database_connectivity() -> tuple[bool, str]:
    """Run a lightweight query to verify database reachability without exposing credentials."""
    try:
        db.session.execute(text("SELECT 1"))
        return True, "connected"
    except Exception:
        return False, "disconnected"


def create_app(config_class=None):
    app = Flask(__name__)

    selected_config = config_class if config_class is not None else get_config()
    app.config.from_object(selected_config)

    if app.config.get("APP_ENV") == "production" and not app.config.get("TESTING"):
        if hasattr(selected_config, "validate_production_settings"):
            selected_config.validate_production_settings()

    configure_logging(app)

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    from app.middleware.error_handlers import register_error_handlers

    # Configure CORS for the configured frontend origin(s)
    cors_origins = app.config.get("CORS_ORIGINS") or []
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    # JWT Error Handlers
    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return jsonify({
            "success": False,
            "message": "Authorization header missing or invalid token format.",
        }), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(callback):
        return jsonify({
            "success": False,
            "message": "Token is invalid or expired. Please log in again.",
        }), 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            "success": False,
            "message": "Your session has expired. Please log in again.",
        }), 401

    register_error_handlers(app)

    # Register blueprints
    from app.routes.auth_routes import auth_bp
    from app.routes.doctor_routes import doctor_bp
    from app.routes.appointment_routes import appointment_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.contact_routes import contact_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(doctor_bp, url_prefix="/api/doctors")
    app.register_blueprint(appointment_bp, url_prefix="/api/appointments")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(contact_bp, url_prefix="/api")

    def _health_response():
        db_ok, db_status = _check_database_connectivity()
        status_code = 200 if db_ok else 503
        return jsonify({
            "status": "healthy" if db_ok else "unhealthy",
            "service": "CarePulse Hospital Appointment System API",
            "version": "1.0.0",
            "database": db_status,
        }), status_code

    @app.route("/health", methods=["GET"])
    def root_health_check():
        return _health_response()

    @app.route("/api/health", methods=["GET"])
    def api_health_check():
        return _health_response()

    return app
