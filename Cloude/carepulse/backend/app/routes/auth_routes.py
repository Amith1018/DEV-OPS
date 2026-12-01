import re
import json
import logging
import secrets
from datetime import datetime, timedelta
from urllib.parse import quote_plus
from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash
from app import db
from app.models.user import User
from app.models.email_otp import EmailOTP
from app.models.password_reset import PasswordResetToken
from app.services.email_service import send_otp_email, send_password_reset_email
from app.services.lambda_service import dispatch_email, invoke_otp_lambda

auth_bp = Blueprint('auth', __name__)
logger = logging.getLogger(__name__)

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'


def _generate_otp_code(email: str) -> str:
    """Generate a 6-digit OTP via OTP Lambda when enabled, else local CSPRNG."""
    lambda_otp_res = invoke_otp_lambda("generate", {"email": email, "purpose": "registration"})
    if lambda_otp_res and re.fullmatch(r"\d{6}", str(lambda_otp_res.get("otp", ""))):
        return str(lambda_otp_res["otp"])
    return f"{secrets.randbelow(900000) + 100000}"

@auth_bp.route('/register', methods=['POST'])
def register():
    """
    Step 1 of registration:
    Validates form data, generates a 6-digit OTP, saves pending registration securely,
    and sends the OTP to the user's email via Gmail SMTP.
    Account is NOT created until OTP is verified.
    """
    data = request.get_json() or {}

    full_name = data.get('full_name', '').strip()
    email = data.get('email', '').strip().lower()
    mobile = data.get('mobile', '').strip()
    password = data.get('password', '')
    confirm_password = data.get('confirm_password', '')
    gender = data.get('gender', '').strip()
    age = data.get('age')
    address = data.get('address', '').strip()

    # Validations
    if not full_name:
        return jsonify({'success': False, 'message': 'Full name is required.'}), 400
    if not email or not re.match(EMAIL_REGEX, email):
        return jsonify({'success': False, 'message': 'A valid email address is required.'}), 400
    clean_phone = re.sub(r'\D', '', mobile)
    if not mobile or len(clean_phone) < 10:
        return jsonify({'success': False, 'message': 'A valid 10-digit mobile number is required.'}), 400
    if not password or len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters long.'}), 400
    if password != confirm_password:
        return jsonify({'success': False, 'message': 'Passwords do not match.'}), 400

    parsed_age = None
    if age not in [None, '']:
        try:
            parsed_age = int(age)
            if parsed_age < 0 or parsed_age > 130:
                return jsonify({'success': False, 'message': 'Please enter a realistic age.'}), 400
        except ValueError:
            return jsonify({'success': False, 'message': 'Age must be a valid number.'}), 400

    # Check for existing email or mobile in users table
    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'An account with this email already exists. Please log in.'}), 409
    if User.query.filter_by(mobile=mobile).first():
        return jsonify({'success': False, 'message': 'An account with this mobile number already exists.'}), 409

    # Generate a cryptographically secure 6-digit OTP (optionally via OTP Lambda)
    otp_code = _generate_otp_code(email)

    # Prepare pending user payload (hash password immediately so plaintext is never stored)
    pending_payload = {
        'full_name': full_name,
        'email': email,
        'mobile': mobile,
        'password_hash': generate_password_hash(password),
        'gender': gender if gender else None,
        'age': parsed_age,
        'address': address if address else None,
        'role': 'user'
    }

    now = datetime.utcnow()
    # Invalidate any existing OTP records for this email
    EmailOTP.query.filter_by(email=email, purpose='registration').delete()

    otp_record = EmailOTP(
        email=email,
        purpose='registration',
        payload_data=json.dumps(pending_payload),
        attempts=0,
        expires_at=now + timedelta(minutes=5),
        resend_available_at=now + timedelta(seconds=60),
        created_at=now
    )
    otp_record.set_otp(otp_code)

    try:
        db.session.add(otp_record)
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to initiate registration.'}), 500

    # Dispatch OTP email synchronously via Email Lambda (or local dev fallback outside production)
    email_res = dispatch_email(
        "otp",
        {
            "to_email": email,
            "otp": otp_code,
            "full_name": full_name,
            "idempotency_key": f"otp-register-{otp_record.id}-{secrets.token_hex(6)}",
        },
        local_sender=lambda: send_otp_email(to_email=email, otp=otp_code, full_name=full_name),
        async_invoke=False,
    )

    if not email_res.get('success'):
        logger.error("Failed to dispatch registration OTP email for email_otp_id=%s status=%s", otp_record.id, email_res.get('status'))
        # Preserve OTP record and allow immediate resend when initial email dispatch fails
        try:
            otp_record.resend_available_at = now
            db.session.commit()
        except Exception:
            db.session.rollback()
        return jsonify({
            'success': False,
            'requires_otp': True,
            'email': email,
            'email_status': email_res.get('status', 'failed'),
            'message': 'Registration details were saved, but we could not send the verification email. Please request a new verification code or try again.'
        }), 502

    is_simulated = email_res.get('status') == 'simulated'
    expose_dev_otp = is_simulated and current_app.config.get('APP_ENV') != 'production'

    return jsonify({
        'success': True,
        'requires_otp': True,
        'message': f'A 6-digit verification code has been sent to {email}.' if not is_simulated else f'Verification code generated for {email}. (Simulation Mode)',
        'email': email,
        'expires_in_seconds': 300,
        'resend_cooldown_seconds': 60,
        'email_status': email_res.get('status'),
        'dev_otp': otp_code if expose_dev_otp else None
    }), 200


@auth_bp.route('/verify-email', methods=['POST'])
def verify_email():
    """
    Step 2 of registration:
    Verifies the 6-digit OTP and creates the user account in the MySQL database.
    """
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    otp = data.get('otp', '').strip()

    if not email or not otp:
        return jsonify({'success': False, 'message': 'Email and verification OTP are required.'}), 400

    otp_record = EmailOTP.query.filter_by(email=email, purpose='registration').order_by(EmailOTP.created_at.desc()).first()

    if not otp_record:
        return jsonify({'success': False, 'message': 'No pending registration found for this email. Please register again.'}), 404

    # Check expiration (5 minutes)
    if otp_record.is_expired():
        return jsonify({'success': False, 'message': 'Verification code has expired. Please click "Resend Code" to get a new one.'}), 400

    # Check rate limiting: max 5 attempts
    if otp_record.attempts >= 5:
        return jsonify({'success': False, 'message': 'Maximum attempts exceeded for this code. Please request a new OTP.'}), 429

    # Verify OTP
    if not otp_record.check_otp(otp):
        otp_record.attempts += 1
        db.session.commit()
        remaining = 5 - otp_record.attempts
        return jsonify({
            'success': False,
            'message': f'Incorrect verification code. {remaining} attempt(s) remaining.' if remaining > 0 else 'Maximum attempts reached. Please request a new OTP.'
        }), 400

    # OTP is valid! Unpack pending payload and create the user account
    try:
        user_data = json.loads(otp_record.payload_data)

        # Check again if user was created in the meantime
        if User.query.filter_by(email=email).first():
            db.session.delete(otp_record)
            db.session.commit()
            return jsonify({'success': False, 'message': 'Account already exists. Please log in.'}), 409

        new_user = User(
            full_name=user_data['full_name'],
            email=user_data['email'],
            mobile=user_data['mobile'],
            password_hash=user_data['password_hash'],
            gender=user_data.get('gender'),
            age=user_data.get('age'),
            address=user_data.get('address'),
            role=user_data.get('role', 'user')
        )
        db.session.add(new_user)
        # Delete used OTP
        db.session.delete(otp_record)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Email verified successfully! Your account is active. You can now log in.',
            'user': new_user.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Could not complete account creation: {str(e)}'}), 500


@auth_bp.route('/resend-otp', methods=['POST'])
def resend_otp():
    """
    Resends a new OTP to the email address with a 60-second cooldown rate limit.
    """
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    if not email or not re.match(EMAIL_REGEX, email):
        return jsonify({'success': False, 'message': 'A valid email address is required.'}), 400

    otp_record = EmailOTP.query.filter_by(email=email, purpose='registration').order_by(EmailOTP.created_at.desc()).first()

    if not otp_record:
        return jsonify({'success': False, 'message': 'No pending registration found. Please register first.'}), 404

    # Check 60-second cooldown
    now = datetime.utcnow()
    if not otp_record.can_resend():
        seconds_left = int((otp_record.resend_available_at - now).total_seconds())
        return jsonify({
            'success': False,
            'message': f'Please wait {max(1, seconds_left)} seconds before requesting a new code.',
            'seconds_remaining': max(1, seconds_left)
        }), 429

    # Generate new OTP & refresh expiration & cooldown
    new_otp = _generate_otp_code(email)
    otp_record.set_otp(new_otp)
    otp_record.attempts = 0
    otp_record.expires_at = now + timedelta(minutes=5)
    otp_record.resend_available_at = now + timedelta(seconds=60)

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to generate new verification code.'}), 500

    # Extract user's name for email template
    full_name = "Patient"
    try:
        user_info = json.loads(otp_record.payload_data or "{}")
        full_name = user_info.get("full_name", "Patient")
    except Exception:
        pass

    recipient_email = otp_record.email
    email_res = dispatch_email(
        "otp",
        {
            "to_email": recipient_email,
            "otp": new_otp,
            "full_name": full_name,
            "idempotency_key": f"otp-resend-{otp_record.id}-{secrets.token_hex(6)}",
        },
        local_sender=lambda: send_otp_email(to_email=recipient_email, otp=new_otp, full_name=full_name),
        async_invoke=False,
    )

    if not email_res.get('success'):
        logger.error("Failed to dispatch resend OTP email for email_otp_id=%s status=%s", otp_record.id, email_res.get('status'))
        try:
            otp_record.resend_available_at = now
            db.session.commit()
        except Exception:
            db.session.rollback()
        return jsonify({
            'success': False,
            'email': recipient_email,
            'email_status': email_res.get('status', 'failed'),
            'message': 'Could not send a new verification code right now. Please try again.'
        }), 502

    is_simulated = email_res.get('status') == 'simulated'
    expose_dev_otp = is_simulated and current_app.config.get('APP_ENV') != 'production'

    return jsonify({
        'success': True,
        'message': f'A fresh verification code has been sent to {recipient_email}.',
        'resend_cooldown_seconds': 60,
        'email_status': email_res.get('status'),
        'dev_otp': new_otp if expose_dev_otp else None
    }), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    """
    Generates a secure password reset token (valid for 15 minutes) and emails
    a reset link via Gmail SMTP.
    """
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    if not email or not re.match(EMAIL_REGEX, email):
        return jsonify({'success': False, 'message': 'Please provide a valid registered email address.'}), 400

    user = User.query.filter_by(email=email).first()

    # Always return a neutral success response to prevent account enumeration attacks
    neutral_message = 'If an account exists with this email, a password reset link will be sent shortly.'
    if not user:
        return jsonify({
            'success': True,
            'message': neutral_message
        }), 200

    # Generate secure 32-byte token
    token = secrets.token_urlsafe(32)
    now = datetime.utcnow()

    # Invalidate previous unused reset tokens for this user
    PasswordResetToken.query.filter_by(user_id=user.id, used=False).update({'used': True})

    reset_record = PasswordResetToken(
        user_id=user.id,
        expires_at=now + timedelta(minutes=15),
        used=False,
        created_at=now
    )
    reset_record.set_token(token)

    try:
        db.session.add(reset_record)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to process password reset: {str(e)}'}), 500

    # Build reset link for React frontend
    frontend_url = current_app.config.get("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    reset_link = f"{frontend_url}/reset-password?token={token}&email={quote_plus(user.email)}"

    # Send reset email asynchronously via Email Lambda (or local dev fallback outside production)
    email_res = dispatch_email(
        "password_reset",
        {
            "to_email": user.email,
            "reset_link": reset_link,
            "full_name": user.full_name,
            "idempotency_key": f"pwd-reset-{user.id}-{reset_record.id}",
        },
        local_sender=lambda: send_password_reset_email(to_email=user.email, reset_link=reset_link, full_name=user.full_name),
        async_invoke=True,
    )
    if not email_res.get('success'):
        logger.error("Failed to queue password reset email for user_id=%s status=%s", user.id, email_res.get('status'))

    return jsonify({
        'success': True,
        'message': neutral_message
    }), 200


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    """
    Verifies the password reset token and updates the user's password.
    """
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    token = data.get('token', '').strip()
    new_password = data.get('new_password', '')
    confirm_password = data.get('confirm_password', '')

    if not email or not token or not new_password:
        return jsonify({'success': False, 'message': 'Email, token, and new password are required.'}), 400

    if len(new_password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters long.'}), 400

    if new_password != confirm_password:
        return jsonify({'success': False, 'message': 'Passwords do not match.'}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'success': False, 'message': 'Invalid reset request or user not found.'}), 400

    # Find valid unused token
    reset_record = PasswordResetToken.query.filter_by(user_id=user.id, used=False).order_by(PasswordResetToken.created_at.desc()).first()

    if not reset_record or reset_record.is_expired():
        return jsonify({'success': False, 'message': 'Password reset link has expired or already been used. Please request a new one.'}), 400

    if not reset_record.check_token(token):
        return jsonify({'success': False, 'message': 'Invalid password reset token.'}), 400

    # Update password and mark token used
    user.set_password(new_password)
    reset_record.used = True

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to update password: {str(e)}'}), 500

    return jsonify({
        'success': True,
        'message': 'Password updated successfully! You can now log in with your new password.'
    }), 200


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    identifier = data.get('identifier', '').strip()  # Can be email or mobile
    password = data.get('password', '')

    if not identifier or not password:
        return jsonify({'success': False, 'message': 'Please enter your email/mobile and password.'}), 400

    # Search user by email or mobile
    user = User.query.filter(
        (User.email == identifier.lower()) | (User.mobile == identifier)
    ).first()

    if not user or not user.check_password(password):
        return jsonify({'success': False, 'message': 'Invalid credentials. Please verify your details.'}), 401

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            'role': user.role,
            'full_name': user.full_name,
            'email': user.email
        }
    )

    return jsonify({
        'success': True,
        'message': 'Login successful!',
        'token': access_token,
        'user': user.to_dict()
    }), 200


@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404

    return jsonify({
        'success': True,
        'user': user.to_dict()
    }), 200


@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404

    data = request.get_json() or {}
    full_name = data.get('full_name', '').strip()
    mobile = data.get('mobile', '').strip()
    gender = data.get('gender', '').strip()
    age = data.get('age')
    address = data.get('address', '').strip()

    if full_name:
        user.full_name = full_name
    if mobile:
        existing_mobile = User.query.filter(User.mobile == mobile, User.id != user_id).first()
        if existing_mobile:
            return jsonify({'success': False, 'message': 'Mobile number is already used by another account.'}), 409
        user.mobile = mobile
    if gender:
        user.gender = gender
    if age not in [None, '']:
        try:
            parsed_age = int(age)
            if 0 <= parsed_age <= 130:
                user.age = parsed_age
        except ValueError:
            return jsonify({'success': False, 'message': 'Invalid age.'}), 400
    if address is not None:
        user.address = address

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to update profile: {str(e)}'}), 500

    return jsonify({
        'success': True,
        'message': 'Profile updated successfully!',
        'user': user.to_dict()
    }), 200
