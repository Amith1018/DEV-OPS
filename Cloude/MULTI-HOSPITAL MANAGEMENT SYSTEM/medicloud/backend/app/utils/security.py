import secrets
import string

ROLES = ("super_admin", "hospital_admin", "doctor", "patient")

ROLE_SUPER_ADMIN = "super_admin"
ROLE_HOSPITAL_ADMIN = "hospital_admin"
ROLE_DOCTOR = "doctor"
ROLE_PATIENT = "patient"


def generate_otp_code(length: int = 6) -> str:
    return "".join(secrets.choice(string.digits) for _ in range(length))


def generate_reset_token() -> str:
    return secrets.token_urlsafe(32)


def generate_code(prefix: str) -> str:
    suffix = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
    return f"{prefix}-{suffix}"
