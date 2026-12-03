from app.routes.analytics import analytics_bp
from app.routes.appointments import appointments_bp
from app.routes.audit_logs import audit_logs_bp
from app.routes.auth import auth_bp
from app.routes.bed_availability import bed_availability_bp
from app.routes.departments import departments_bp
from app.routes.doctors import doctor_portal_bp, doctors_public_bp
from app.routes.emergency import emergency_bp
from app.routes.hospital_admin import hospital_admin_bp
from app.routes.hospitals import hospitals_bp
from app.routes.notifications import notifications_bp
from app.routes.patients import patient_bp
from app.routes.superadmin import superadmin_bp

__all__ = [
    "auth_bp",
    "superadmin_bp",
    "hospitals_bp",
    "hospital_admin_bp",
    "doctor_portal_bp",
    "doctors_public_bp",
    "patient_bp",
    "departments_bp",
    "appointments_bp",
    "emergency_bp",
    "bed_availability_bp",
    "notifications_bp",
    "analytics_bp",
    "audit_logs_bp",
]
