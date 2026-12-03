import html
import smtplib
import threading
import time
from collections import defaultdict
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from flask import current_app

from app.extensions import db
from app.services.lambda_service import invoke_email_lambda

_welcome_locks_guard = threading.Lock()
_welcome_user_locks: dict[int, threading.Lock] = defaultdict(threading.Lock)


def _get_welcome_lock(user_id: int) -> threading.Lock:
    with _welcome_locks_guard:
        return _welcome_user_locks[int(user_id)]


def _send_via_local_smtp(to_email: str, subject: str, html_body: str, text_body: str) -> tuple[bool, str]:
    """Local SMTP STARTTLS fallback used only when USE_LAMBDA_EMAIL is false."""
    username = current_app.config.get("MAIL_USERNAME", "")
    password = current_app.config.get("MAIL_PASSWORD", "")
    server_host = current_app.config.get("MAIL_SERVER", "smtp.gmail.com")
    server_port = int(current_app.config.get("MAIL_PORT", 587))
    use_tls = bool(current_app.config.get("MAIL_USE_TLS", True))
    sender = current_app.config.get("MAIL_DEFAULT_SENDER") or username

    if not username or not password:
        if current_app.config.get("TESTING"):
            return True, "Test mode simulated delivery."
        current_app.logger.error(
            "Email delivery blocked: USE_LAMBDA_EMAIL is false and MAIL_USERNAME/MAIL_PASSWORD are not configured."
        )
        return (
            False,
            "Email delivery is not configured. Set USE_LAMBDA_EMAIL=true or configure MAIL_USERNAME and MAIL_PASSWORD in backend/.env.",
        )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = to_email
    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    with smtplib.SMTP(server_host, server_port, timeout=15) as smtp:
        smtp.ehlo()
        if use_tls:
            smtp.starttls()
            smtp.ehlo()
        smtp.login(username, password)
        smtp.send_message(msg)
    return True, "Email sent via SMTP."


def dispatch_email(
    email_type: str,
    to_email: str,
    data: dict,
    idempotency_key: str | None = None,
    max_retries: int = 2,
) -> tuple[bool, str]:
    """Send transactional email via carepulse-email-notification Lambda (or local SMTP in dev)."""
    payload = {
        "email_type": email_type,
        "to_email": to_email,
        "data": data,
        "idempotency_key": idempotency_key,
    }

    if current_app.config.get("USE_LAMBDA_EMAIL", False):
        last_msg = "Email delivery failed."
        for attempt in range(max_retries):
            ok, msg, _ = invoke_email_lambda(payload)
            if ok:
                return True, msg
            last_msg = msg
            if attempt < max_retries - 1:
                time.sleep(0.5)
        current_app.logger.error(
            "Email dispatch failed after retries: type=%s recipient=%s",
            email_type,
            to_email,
        )
        return False, last_msg

    # Local dev / test fallback when Lambda is disabled
    subject = data.get("subject") or f"MediCloud Notification ({email_type})"
    text_body = data.get("text_body") or f"MediCloud notification for {email_type}."
    html_body = data.get("html_body") or f"<p>{text_body}</p>"
    try:
        return _send_via_local_smtp(to_email, subject, html_body, text_body)
    except Exception as exc:
        current_app.logger.error("Local SMTP dispatch failed: %s", type(exc).__name__)
        return False, "Failed to send email via SMTP."


def send_otp_email(to_email: str, full_name: str, otp_code: str, expiry_minutes: int = 5) -> tuple[bool, str]:
    html_body = (
        "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px'>"
        "<h2 style='color:#0066cc;margin-top:0'>MediCloud Email Verification</h2>"
        f"<p>Hello {full_name},</p>"
        "<p>Use the verification code below to activate your MediCloud account:</p>"
        f"<div style='font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 20px;background:#f0f7ff;color:#003870;border-radius:8px;text-align:center'>{otp_code}</div>"
        f"<p style='color:#475569;font-size:13px'>This code expires in {expiry_minutes} minutes. Never share it with anyone.</p>"
        "</div>"
    )
    return dispatch_email(
        email_type="otp",
        to_email=to_email,
        data={
            "full_name": full_name,
            "otp": otp_code,
            "expiry_minutes": expiry_minutes,
            "brand_name": "MediCloud",
            "subject": "MediCloud - Email Verification OTP",
            "text_body": (
                f"Hello {full_name}, your MediCloud verification code is {otp_code}. "
                f"It expires in {expiry_minutes} minutes."
            ),
            "html_body": html_body,
        },
        idempotency_key=None,  # OTP resends must deliver fresh codes
        max_retries=2,
    )


def send_password_reset_email(
    to_email: str, full_name: str, reset_url: str, expiry_minutes: int = 15, idempotency_key: str | None = None
) -> tuple[bool, str]:
    html_body = (
        "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px'>"
        "<h2 style='color:#0066cc;margin-top:0'>MediCloud Password Reset</h2>"
        f"<p>Hello {full_name},</p>"
        f"<p>Click below to reset your password (valid for {expiry_minutes} minutes):</p>"
        f"<p><a href='{reset_url}' style='display:inline-block;padding:12px 22px;background:#0066cc;color:#fff;text-decoration:none;border-radius:8px;font-weight:600'>Reset Password</a></p>"
        "</div>"
    )
    return dispatch_email(
        email_type="password_reset",
        to_email=to_email,
        data={
            "full_name": full_name,
            "reset_url": reset_url,
            "expiry_minutes": expiry_minutes,
            "brand_name": "MediCloud",
            "subject": "MediCloud - Password Reset Request",
            "text_body": (
                f"Hello {full_name}, reset your MediCloud password using this link "
                f"(valid for {expiry_minutes} minutes): {reset_url}"
            ),
            "html_body": html_body,
        },
        idempotency_key=idempotency_key,
        max_retries=2,
    )


def send_appointment_confirmation_email(appointment) -> tuple[bool, str]:
    patient_user = appointment.patient.user if appointment.patient else None
    if not patient_user:
        return False, "Patient email not found."
    return dispatch_email(
        email_type="appointment_confirmation",
        to_email=patient_user.email,
        data={
            "patient_name": patient_user.full_name,
            "appointment_code": appointment.appointment_code,
            "hospital_name": appointment.hospital.name if appointment.hospital else "MediCloud Hospital",
            "department_name": appointment.department.name if appointment.department else "General",
            "doctor_name": appointment.doctor.doctor_name if appointment.doctor else "Assigned Doctor",
            "appointment_date": appointment.appointment_date.isoformat(),
            "appointment_time": appointment.appointment_time,
            "status": appointment.status,
            "brand_name": "MediCloud",
            "subject": f"MediCloud Appointment Confirmed ({appointment.appointment_code})",
            "text_body": (
                f"Your appointment {appointment.appointment_code} at "
                f"{appointment.hospital.name if appointment.hospital else 'MediCloud'} "
                f"with {appointment.doctor.doctor_name if appointment.doctor else 'Doctor'} "
                f"on {appointment.appointment_date.isoformat()} at {appointment.appointment_time} is {appointment.status}."
            ),
        },
        idempotency_key=f"apt-confirm-{appointment.id}",
        max_retries=2,
    )


def send_appointment_status_email(appointment, reason: str | None = None) -> tuple[bool, str]:
    patient_user = appointment.patient.user if appointment.patient else None
    if not patient_user:
        return False, "Patient email not found."
    return dispatch_email(
        email_type="appointment_status",
        to_email=patient_user.email,
        data={
            "patient_name": patient_user.full_name,
            "appointment_code": appointment.appointment_code,
            "hospital_name": appointment.hospital.name if appointment.hospital else "MediCloud Hospital",
            "doctor_name": appointment.doctor.doctor_name if appointment.doctor else "Assigned Doctor",
            "appointment_date": appointment.appointment_date.isoformat(),
            "appointment_time": appointment.appointment_time,
            "status": appointment.status,
            "reason": reason or appointment.status_reason or "",
            "brand_name": "MediCloud",
            "subject": f"MediCloud Appointment Update ({appointment.appointment_code}: {appointment.status.title()})",
            "text_body": (
                f"Appointment {appointment.appointment_code} status is now '{appointment.status}'."
            ),
        },
        idempotency_key=f"apt-status-{appointment.id}-{appointment.status}",
        max_retries=2,
    )


def build_welcome_email_content(user_name: str) -> tuple[str, str, str]:
    """Build responsive HTML and plain-text first-login welcome email."""
    safe_name = html.escape((user_name or "there").strip() or "there")
    raw_name = (user_name or "there").strip() or "there"
    subject = "Welcome to MediCloud! 🏥"
    text_body = (
        f"Hi {raw_name}! 👋\n\n"
        "Welcome to MediCloud!\n\n"
        "Your account is ready. We're here to make healthcare easier and smarter.\n\n"
        "💙 Stay Healthy, Stay Safe!\n\n"
        "Team MediCloud"
    )
    html_body = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to MediCloud</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 6px 24px rgba(11,21,40,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#0066cc 0%,#00b4d8 100%);padding:28px 24px;text-align:center;color:#ffffff;">
              <div style="font-size:28px;line-height:1.2;margin-bottom:6px;">🏥</div>
              <h1 style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.01em;color:#ffffff;">Welcome to MediCloud!</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px;font-size:15px;line-height:1.65;color:#1e293b;">
              <p style="margin:0 0 14px 0;font-size:17px;font-weight:700;color:#0f172a;">Hi {safe_name}! 👋</p>
              <p style="margin:0 0 14px 0;">Welcome to <strong>MediCloud</strong>!</p>
              <p style="margin:0 0 20px 0;color:#475569;">Your account is ready. We're here to make healthcare easier and smarter.</p>
              <div style="background-color:#f0f7ff;border-left:4px solid #0066cc;border-radius:8px;padding:14px 16px;margin-bottom:20px;font-weight:600;color:#003870;">
                💙 Stay Healthy, Stay Safe!
              </div>
              <p style="margin:0;font-weight:700;color:#0f172a;">Team MediCloud</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:14px 24px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              MediCloud Multi-Hospital Healthcare &amp; Emergency Network
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""
    return subject, text_body, html_body


def send_welcome_email(to_email: str, user_name: str, idempotency_key: str | None = None) -> tuple[bool, str]:
    subject, text_body, html_body = build_welcome_email_content(user_name)
    return dispatch_email(
        email_type="welcome",
        to_email=to_email,
        data={
            "user_name": user_name,
            "brand_name": "MediCloud",
            "subject": subject,
            "text_body": text_body,
            "html_body": html_body,
        },
        idempotency_key=idempotency_key,
        max_retries=2,
    )


def send_welcome_email_if_first_login(user_id: int) -> bool:
    """Send welcome email only on first successful login, safely under concurrency.

    Never raises or interrupts login if SMTP fails, and sets welcome_email_sent=True
    only after delivery succeeds.
    """
    from app.models import User

    lock = _get_welcome_lock(user_id)
    with lock:
        try:
            query = User.query.filter_by(id=user_id)
            if db.engine.dialect.name != "sqlite":
                query = query.with_for_update()
            user = query.first()
            if not user or user.welcome_email_sent:
                return False

            delivered, err_msg = send_welcome_email(
                to_email=user.email,
                user_name=user.full_name,
                idempotency_key=f"welcome-{user.id}",
            )
            if delivered:
                user.welcome_email_sent = True
                db.session.commit()
                return True

            current_app.logger.warning(
                "First-login welcome email not sent for user_id=%s: %s",
                user_id,
                err_msg,
            )
            return False
        except Exception as exc:
            db.session.rollback()
            current_app.logger.error(
                "Welcome email check/dispatch failed for user_id=%s (%s)",
                user_id,
                type(exc).__name__,
            )
            return False
