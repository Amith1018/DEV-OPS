import json
from datetime import datetime, timedelta

from flask import Blueprint, current_app, g, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.middleware.auth_middleware import role_required
from app.middleware.rate_limiter import rate_limit
from app.models import (
    EmailOTP,
    Hospital,
    HospitalAdmin,
    PasswordResetToken,
    Patient,
    PlatformSetting,
    TokenBlocklist,
    User,
)
from app.services.audit_service import record_audit
from app.services.bed_service import create_default_beds_for_hospital
from app.services.email_service import (
    send_otp_email,
    send_password_reset_email,
    send_welcome_email_if_first_login,
)
from app.services.notification_service import create_notification
from app.utils import (
    ROLE_DOCTOR,
    ROLE_HOSPITAL_ADMIN,
    ROLE_PATIENT,
    ROLE_SUPER_ADMIN,
    clean_str,
    generate_code,
    generate_otp_code,
    generate_reset_token,
    is_valid_email,
    is_valid_mobile,
    normalize_mobile,
    parse_iso_date,
    validate_password_strength,
)

auth_bp = Blueprint("auth", __name__)


def _issue_tokens(user: User) -> tuple[str, str]:
    claims = {
        "role": user.role,
        "hospital_id": user.get_hospital_id(),
    }
    access_token = create_access_token(identity=str(user.id), additional_claims=claims)
    refresh_token = create_refresh_token(identity=str(user.id), additional_claims=claims)
    return access_token, refresh_token


@auth_bp.route("/register", methods=["POST"])
@rate_limit(max_requests=10, window_seconds=60, key_prefix="auth_register")
def register():
    """Register a new patient account and dispatch 6-digit OTP via email Lambda."""
    setting = PlatformSetting.query.filter_by(setting_key="allow_patient_self_registration").first()
    if setting and str(setting.setting_value).lower() == "false":
        return jsonify({"success": False, "message": "Patient registration is currently disabled."}), 403

    data = request.get_json(silent=True) or {}
    full_name = clean_str(data.get("full_name"), 150)
    email = clean_str(data.get("email"), 150).lower()
    mobile = normalize_mobile(data.get("mobile", ""))
    password = data.get("password", "")
    gender = clean_str(data.get("gender"), 20) or None
    address = clean_str(data.get("address"), 500) or None
    city = clean_str(data.get("city"), 100) or None
    state = clean_str(data.get("state"), 100) or None
    dob = parse_iso_date(data.get("date_of_birth"))
    age = data.get("age")

    if not full_name or len(full_name) < 2:
        return jsonify({"success": False, "message": "Full name is required."}), 400
    if not is_valid_email(email):
        return jsonify({"success": False, "message": "Valid email address is required."}), 400
    if not is_valid_mobile(mobile):
        return jsonify({"success": False, "message": "Valid mobile number is required."}), 400

    pw_ok, pw_err = validate_password_strength(password)
    if not pw_ok:
        return jsonify({"success": False, "message": pw_err}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "message": "An account with this email already exists."}), 409
    if User.query.filter_by(mobile=mobile).first():
        return jsonify({"success": False, "message": "An account with this mobile number already exists."}), 409

    # Never allow client to set privileged roles during public signup
    payload = {
        "full_name": full_name,
        "email": email,
        "mobile": mobile,
        "password_hash": generate_password_hash(password),
        "gender": gender,
        "age": int(age) if age not in (None, "") else None,
        "date_of_birth": dob.isoformat() if dob else None,
        "address": address,
        "city": city,
        "state": state,
        "primary_hospital_id": data.get("primary_hospital_id"),
    }

    otp_code = generate_otp_code(6)
    now = datetime.utcnow()
    expiry_min = int(current_app.config.get("OTP_EXPIRY_MINUTES", 5))
    cooldown_sec = int(current_app.config.get("OTP_RESEND_COOLDOWN_SECONDS", 60))

    otp_record = EmailOTP.query.filter_by(email=email, purpose="registration").first()
    if not otp_record:
        otp_record = EmailOTP(email=email, purpose="registration")
        db.session.add(otp_record)

    otp_record.set_otp(otp_code)
    otp_record.payload_data = json.dumps(payload)
    otp_record.attempts = 0
    otp_record.expires_at = now + timedelta(minutes=expiry_min)
    otp_record.resend_available_at = now + timedelta(seconds=cooldown_sec)
    db.session.commit()

    delivered, delivery_msg = send_otp_email(email, full_name, otp_code, expiry_minutes=expiry_min)
    if not delivered:
        return (
            jsonify(
                {
                    "success": False,
                    "message": f"Unable to deliver verification OTP email: {delivery_msg}",
                }
            ),
            502,
        )

    return (
        jsonify(
            {
                "success": True,
                "message": "Verification OTP sent to your email. It expires in 5 minutes.",
                "email": email,
                "resend_cooldown_seconds": cooldown_sec,
            }
        ),
        200,
    )


@auth_bp.route("/verify-otp", methods=["POST"])
@rate_limit(max_requests=15, window_seconds=60, key_prefix="auth_verify_otp")
def verify_otp():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 150).lower()
    otp_code = clean_str(data.get("otp"), 10)

    if not is_valid_email(email) or not otp_code:
        return jsonify({"success": False, "message": "Email and 6-digit OTP are required."}), 400

    otp_record = EmailOTP.query.filter_by(email=email, purpose="registration").first()
    if not otp_record:
        return jsonify({"success": False, "message": "No pending registration OTP found for this email."}), 404

    if otp_record.is_expired():
        return jsonify({"success": False, "message": "OTP has expired. Please request a new code."}), 400

    max_attempts = int(current_app.config.get("OTP_MAX_ATTEMPTS", 5))
    if otp_record.attempts >= max_attempts:
        return (
            jsonify(
                {
                    "success": False,
                    "message": "Maximum OTP verification attempts exceeded. Please resend a new OTP.",
                }
            ),
            429,
        )

    if not otp_record.check_otp(otp_code):
        otp_record.attempts += 1
        db.session.commit()
        remaining = max(0, max_attempts - otp_record.attempts)
        return (
            jsonify(
                {
                    "success": False,
                    "message": f"Invalid OTP code. {remaining} attempt(s) remaining.",
                }
            ),
            400,
        )

    payload = json.loads(otp_record.payload_data or "{}")
    if User.query.filter_by(email=email).first():
        db.session.delete(otp_record)
        db.session.commit()
        return jsonify({"success": False, "message": "Account already verified. Please log in."}), 409

    user = User(
        full_name=payload.get("full_name", "Patient"),
        email=email,
        mobile=payload.get("mobile"),
        password_hash=payload.get("password_hash"),
        role=ROLE_PATIENT,
        status="active",
        is_verified=True,
    )
    db.session.add(user)
    db.session.flush()

    dob = parse_iso_date(payload.get("date_of_birth"))
    primary_hospital_id = payload.get("primary_hospital_id")
    if primary_hospital_id:
        hosp = Hospital.query.filter_by(id=primary_hospital_id, status="active", is_deleted=False).first()
        primary_hospital_id = hosp.id if hosp else None

    patient = Patient(
        user_id=user.id,
        primary_hospital_id=primary_hospital_id,
        date_of_birth=dob,
        age=payload.get("age"),
        gender=payload.get("gender"),
        address=payload.get("address"),
        city=payload.get("city"),
        state=payload.get("state"),
        status="active",
    )
    db.session.add(patient)
    db.session.delete(otp_record)

    record_audit(
        action="auth.patient_registered",
        target_type="user",
        target_id=user.id,
        actor_user=user,
        hospital_id=primary_hospital_id,
    )
    db.session.commit()

    access_token, refresh_token = _issue_tokens(user)
    return (
        jsonify(
            {
                "success": True,
                "message": "Email verified and account activated successfully.",
                "access_token": access_token,
                "refresh_token": refresh_token,
                "user": user.to_dict(),
            }
        ),
        201,
    )


@auth_bp.route("/resend-otp", methods=["POST"])
@rate_limit(max_requests=6, window_seconds=60, key_prefix="auth_resend_otp")
def resend_otp():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 150).lower()
    if not is_valid_email(email):
        return jsonify({"success": False, "message": "Valid email is required."}), 400

    otp_record = EmailOTP.query.filter_by(email=email, purpose="registration").first()
    if not otp_record:
        return jsonify({"success": False, "message": "No pending registration found for this email."}), 404

    if not otp_record.can_resend():
        wait_seconds = max(1, int((otp_record.resend_available_at - datetime.utcnow()).total_seconds()))
        return (
            jsonify(
                {
                    "success": False,
                    "message": f"Please wait {wait_seconds}s before requesting another OTP.",
                    "retry_after_seconds": wait_seconds,
                }
            ),
            429,
        )

    payload = json.loads(otp_record.payload_data or "{}")
    otp_code = generate_otp_code(6)
    now = datetime.utcnow()
    expiry_min = int(current_app.config.get("OTP_EXPIRY_MINUTES", 5))
    cooldown_sec = int(current_app.config.get("OTP_RESEND_COOLDOWN_SECONDS", 60))

    otp_record.set_otp(otp_code)
    otp_record.attempts = 0
    otp_record.expires_at = now + timedelta(minutes=expiry_min)
    otp_record.resend_available_at = now + timedelta(seconds=cooldown_sec)
    db.session.commit()

    delivered, delivery_msg = send_otp_email(
        email, payload.get("full_name", "Patient"), otp_code, expiry_minutes=expiry_min
    )
    if not delivered:
        return (
            jsonify(
                {
                    "success": False,
                    "message": f"Unable to deliver verification OTP email: {delivery_msg}",
                }
            ),
            502,
        )

    return (
        jsonify(
            {
                "success": True,
                "message": "A new verification OTP has been sent to your email.",
                "resend_cooldown_seconds": cooldown_sec,
            }
        ),
        200,
    )


@auth_bp.route("/login", methods=["POST"])
@rate_limit(max_requests=12, window_seconds=60, key_prefix="auth_login")
def login():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 150).lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"success": False, "message": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"success": False, "message": "Invalid email or password."}), 401

    if user.status != "active":
        return (
            jsonify(
                {
                    "success": False,
                    "message": f"Account is currently {user.status}. Contact administrator.",
                }
            ),
            403,
        )

    if not user.is_verified:
        return jsonify({"success": False, "message": "Email verification is incomplete."}), 403

    # Enforce hospital status for hospital-bound roles
    hospital_id = user.get_hospital_id()
    if user.role in (ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR):
        if not hospital_id:
            return jsonify({"success": False, "message": "No hospital associated with this account."}), 403
        hospital = Hospital.query.filter_by(id=hospital_id, is_deleted=False).first()
        if not hospital or hospital.status != "active":
            status_label = hospital.status if hospital else "missing"
            return (
                jsonify(
                    {
                        "success": False,
                        "message": f"Hospital access blocked: hospital status is '{status_label}'.",
                    }
                ),
                403,
            )
        if user.role == ROLE_HOSPITAL_ADMIN and user.hospital_admin_profile.status != "active":
            return jsonify({"success": False, "message": "Hospital administrator profile is inactive."}), 403
        if user.role == ROLE_DOCTOR and user.doctor_profile.status != "active":
            return jsonify({"success": False, "message": "Doctor profile is inactive."}), 403

    user.last_login_at = datetime.utcnow()
    record_audit(
        action="auth.login",
        target_type="user",
        target_id=user.id,
        actor_user=user,
        hospital_id=hospital_id,
    )
    db.session.commit()

    # Send welcome email only on first successful login; errors never block login
    send_welcome_email_if_first_login(user.id)

    access_token, refresh_token = _issue_tokens(user)
    return (
        jsonify(
            {
                "success": True,
                "message": "Logged in successfully.",
                "access_token": access_token,
                "refresh_token": refresh_token,
                "user": user.to_dict(),
            }
        ),
        200,
    )


@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    jwt_data = get_jwt()
    jti = jwt_data.get("jti")
    user_id = int(get_jwt_identity())
    if jti and not TokenBlocklist.query.filter_by(jti=jti).first():
        db.session.add(TokenBlocklist(jti=jti, token_type="access", user_id=user_id))
    record_audit(
        action="auth.logout",
        target_type="user",
        target_id=user_id,
        actor_user=User.query.get(user_id),
    )
    db.session.commit()
    return jsonify({"success": True, "message": "Logged out successfully."}), 200


@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user or user.status != "active":
        return jsonify({"success": False, "message": "Account inactive or not found."}), 401
    claims = {"role": user.role, "hospital_id": user.get_hospital_id()}
    new_access = create_access_token(identity=str(user.id), additional_claims=claims)
    return jsonify({"success": True, "access_token": new_access, "user": user.to_dict()}), 200


@auth_bp.route("/forgot-password", methods=["POST"])
@rate_limit(max_requests=6, window_seconds=60, key_prefix="auth_forgot_password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 150).lower()
    if not is_valid_email(email):
        return jsonify({"success": False, "message": "Valid email address is required."}), 400

    # Account-enumeration protection: always return identical 200 message
    generic_msg = (
        "If an active account exists for that email, a password reset link has been sent."
    )
    user = User.query.filter_by(email=email, status="active").first()
    if user:
        raw_token = generate_reset_token()
        expiry_min = int(current_app.config.get("PASSWORD_RESET_EXPIRY_MINUTES", 15))
        # Invalidate prior unused tokens for this user
        PasswordResetToken.query.filter_by(user_id=user.id, used=False).update({"used": True})
        token_entry = PasswordResetToken(
            user_id=user.id,
            expires_at=datetime.utcnow() + timedelta(minutes=expiry_min),
            used=False,
        )
        token_entry.set_token(raw_token)
        db.session.add(token_entry)
        db.session.flush()

        frontend_url = current_app.config.get("FRONTEND_URL", "http://localhost:5173").rstrip("/")
        reset_url = f"{frontend_url}/reset-password?token={raw_token}&email={email}"
        delivered, _ = send_password_reset_email(
            to_email=user.email,
            full_name=user.full_name,
            reset_url=reset_url,
            expiry_minutes=expiry_min,
            idempotency_key=f"pw-reset-{token_entry.id}",
        )
        record_audit(
            action="auth.password_reset_requested",
            target_type="user",
            target_id=user.id,
            actor_user=user,
            metadata={"email_dispatched": delivered},
        )
        db.session.commit()

    return jsonify({"success": True, "message": generic_msg}), 200


@auth_bp.route("/reset-password", methods=["POST"])
@rate_limit(max_requests=10, window_seconds=60, key_prefix="auth_reset_password")
def reset_password():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 150).lower()
    token = clean_str(data.get("token"), 255)
    new_password = data.get("new_password") or data.get("password") or ""

    if not is_valid_email(email) or not token:
        return jsonify({"success": False, "message": "Email and reset token are required."}), 400

    pw_ok, pw_err = validate_password_strength(new_password)
    if not pw_ok:
        return jsonify({"success": False, "message": pw_err}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"success": False, "message": "Invalid or expired reset token."}), 400

    tokens = (
        PasswordResetToken.query.filter_by(user_id=user.id, used=False)
        .order_by(PasswordResetToken.created_at.desc())
        .all()
    )
    matched = next((t for t in tokens if not t.is_expired() and t.check_token(token)), None)
    if not matched:
        return jsonify({"success": False, "message": "Invalid or expired reset token."}), 400

    user.set_password(new_password)
    matched.used = True
    record_audit(
        action="auth.password_reset_completed",
        target_type="user",
        target_id=user.id,
        actor_user=user,
    )
    db.session.commit()

    return jsonify({"success": True, "message": "Password has been reset successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@role_required(ROLE_SUPER_ADMIN, ROLE_HOSPITAL_ADMIN, ROLE_DOCTOR, ROLE_PATIENT, require_active_hospital=False)
def me():
    user = g.current_user
    profile = None
    if user.role == ROLE_HOSPITAL_ADMIN and user.hospital_admin_profile:
        profile = user.hospital_admin_profile.to_dict()
    elif user.role == ROLE_DOCTOR and user.doctor_profile:
        profile = user.doctor_profile.to_dict(include_schedule=True)
    elif user.role == ROLE_PATIENT and user.patient_profile:
        profile = user.patient_profile.to_dict(include_clinical=True)
    return jsonify({"success": True, "user": user.to_dict(), "profile": profile}), 200


@auth_bp.route("/hospital-register", methods=["POST"])
@rate_limit(max_requests=5, window_seconds=60, key_prefix="auth_hospital_register")
def hospital_self_register():
    """Submit a new hospital onboarding application (starts in Pending status for Super Admin review)."""
    setting = PlatformSetting.query.filter_by(setting_key="allow_hospital_self_registration").first()
    if setting and str(setting.setting_value).lower() == "false":
        return jsonify({"success": False, "message": "Hospital self-registration is disabled."}), 403

    data = request.get_json(silent=True) or {}
    required = ["name", "registration_number", "email", "phone", "address", "city", "state", "admin_name", "admin_email", "admin_mobile", "admin_password"]
    missing = [f for f in required if not clean_str(data.get(f))]
    if missing:
        return jsonify({"success": False, "message": f"Missing required fields: {', '.join(missing)}"}), 400

    hosp_email = clean_str(data["email"], 150).lower()
    admin_email = clean_str(data["admin_email"], 150).lower()
    admin_mobile = normalize_mobile(data["admin_mobile"])
    if not is_valid_email(hosp_email) or not is_valid_email(admin_email):
        return jsonify({"success": False, "message": "Valid email addresses are required."}), 400
    if not is_valid_mobile(admin_mobile):
        return jsonify({"success": False, "message": "Valid admin mobile number is required."}), 400
    pw_ok, pw_err = validate_password_strength(data["admin_password"])
    if not pw_ok:
        return jsonify({"success": False, "message": pw_err}), 400

    reg_num = clean_str(data["registration_number"], 80)
    if Hospital.query.filter_by(registration_number=reg_num).first():
        return jsonify({"success": False, "message": "Hospital registration number already exists."}), 409
    if User.query.filter_by(email=admin_email).first() or User.query.filter_by(mobile=admin_mobile).first():
        return jsonify({"success": False, "message": "Admin email or mobile is already registered."}), 409

    code = clean_str(data.get("code"), 40).upper() or generate_code("HOSP")
    while Hospital.query.filter_by(code=code).first():
        code = generate_code("HOSP")

    hospital = Hospital(
        name=clean_str(data["name"], 200),
        code=code,
        registration_number=reg_num,
        email=hosp_email,
        phone=clean_str(data["phone"], 30),
        address=clean_str(data["address"], 500),
        city=clean_str(data["city"], 100),
        state=clean_str(data["state"], 100),
        postal_code=clean_str(data.get("postal_code"), 20) or None,
        website=clean_str(data.get("website"), 255) or None,
        description=clean_str(data.get("description"), 2000) or None,
        documents_json=json.dumps(data.get("documents", [])),
        emergency_capable=bool(data.get("emergency_capable", True)),
        status="pending",
    )
    db.session.add(hospital)
    db.session.flush()

    create_default_beds_for_hospital(hospital.id)

    admin_user = User(
        full_name=clean_str(data["admin_name"], 150),
        email=admin_email,
        mobile=admin_mobile,
        role=ROLE_HOSPITAL_ADMIN,
        status="active",
        is_verified=True,
    )
    admin_user.set_password(data["admin_password"])
    db.session.add(admin_user)
    db.session.flush()

    admin_profile = HospitalAdmin(
        user_id=admin_user.id,
        hospital_id=hospital.id,
        designation=clean_str(data.get("admin_designation"), 100) or "Primary Hospital Administrator",
        is_primary=True,
        status="active",
    )
    db.session.add(admin_profile)

    create_notification(
        title="New Hospital Application",
        message=f"{hospital.name} ({hospital.city}) submitted registration for Super Admin approval.",
        notification_type="hospital_approval",
        recipient_role=ROLE_SUPER_ADMIN,
        hospital_id=hospital.id,
    )
    record_audit(
        action="hospital.application_submitted",
        target_type="hospital",
        target_id=hospital.id,
        actor_user=admin_user,
        hospital_id=hospital.id,
        metadata={"hospital_name": hospital.name, "status": "pending"},
    )
    db.session.commit()

    return (
        jsonify(
            {
                "success": True,
                "message": "Hospital registration submitted and awaiting Super Admin approval.",
                "hospital": hospital.to_dict(),
            }
        ),
        201,
    )
