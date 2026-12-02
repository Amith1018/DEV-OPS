import html
import logging
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from flask import current_app, has_app_context

from app.utils.validators import is_valid_email

logger = logging.getLogger(__name__)


def _sanitize_header_text(value: str) -> str:
    return str(value or "").replace("\r", " ").replace("\n", " ").strip()


def _is_production_runtime() -> bool:
    if has_app_context():
        if current_app.config.get("TESTING", False):
            return False
        app_env = str(current_app.config.get("APP_ENV", "")).strip().lower()
        if app_env:
            return app_env == "production"
    app_env = os.getenv("FLASK_ENV", os.getenv("APP_ENV", "development")).strip().lower()
    return app_env == "production"


# Base HTML wrapper for consistent medical branding
def _build_html_template(title: str, preheader: str, body_content: str) -> str:
    safe_title = html.escape(title, quote=True)
    safe_preheader = html.escape(preheader, quote=True)
    return f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{safe_title}</title>
  <style>
    body {{
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f8fafc;
      margin: 0;
      padding: 0;
      color: #0f172a;
      line-height: 1.6;
    }}
    .container {{
      max-width: 600px;
      margin: 30px auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
      border: 1px solid #e2e8f0;
    }}
    .header {{
      background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
      padding: 30px 24px;
      text-align: center;
      color: #ffffff;
    }}
    .brand {{
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.5px;
      margin: 0;
    }}
    .brand-sub {{
      font-size: 13px;
      opacity: 0.9;
      margin-top: 4px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }}
    .content {{
      padding: 36px 30px;
    }}
    .h1 {{
      font-size: 20px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 0;
      margin-bottom: 16px;
    }}
    .card {{
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-radius: 12px;
      padding: 20px;
      margin: 24px 0;
    }}
    .detail-row {{
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #e0f2fe;
      font-size: 14px;
    }}
    .detail-row:last-child {{
      border-bottom: none;
    }}
    .detail-label {{
      color: #64748b;
      font-weight: 500;
    }}
    .detail-value {{
      color: #0f172a;
      font-weight: 600;
      text-align: right;
    }}
    .otp-code {{
      display: inline-block;
      font-size: 32px;
      font-weight: 800;
      letter-spacing: 6px;
      color: #0284c7;
      background: #e0f2fe;
      padding: 12px 28px;
      border-radius: 12px;
      margin: 20px 0;
      border: 1px dashed #0284c7;
      text-align: center;
    }}
    .btn {{
      display: inline-block;
      background: #0284c7;
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 600;
      font-size: 15px;
      padding: 12px 28px;
      border-radius: 8px;
      margin: 20px 0;
    }}
    .footer {{
      background: #f8fafc;
      padding: 24px 30px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 12px;
      color: #64748b;
    }}
    .badge {{
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
    }}
    .badge-confirmed {{ background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }}
    .badge-cancelled {{ background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }}
    .badge-pending {{ background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }}
  </style>
</head>
<body>
  <div style="display:none;font-size:1px;color:#f8fafc;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    {safe_preheader}
  </div>
  <div class="container">
    <div class="header">
      <div class="brand">CarePulse Hospital</div>
      <div class="brand-sub">Smart Healthcare &amp; Appointment System</div>
    </div>
    <div class="content">
      {body_content}
    </div>
    <div class="footer">
      <p style="margin: 0 0 6px 0;"><strong>CarePulse Super Specialty Hospital</strong></p>
      <p style="margin: 0 0 10px 0;">45 Healthcare Boulevard, Bangalore - 560001 | 24/7 Helpline: +91 99999 00000</p>
      <p style="margin: 0; color: #94a3b8;">This is an automated clinical notification. Please do not reply directly to this email.</p>
    </div>
  </div>
</body>
</html>
"""


def send_email(to_email: str, subject: str, html_content: str, text_content: str = None) -> dict:
    """
    Local development/testing SMTP fallback used ONLY when USE_LAMBDA_EMAIL=false
    outside production. Never simulates email delivery in production.
    """
    clean_to = str(to_email or "").strip().lower()
    if not is_valid_email(clean_to) or "\r" in clean_to or "\n" in clean_to:
        return {"success": False, "status": "failed", "error": "Invalid recipient email address."}

    mail_server = os.getenv("MAIL_SERVER", "smtp.gmail.com").strip()
    mail_port = int(os.getenv("MAIL_PORT", 587))
    mail_use_tls = os.getenv("MAIL_USE_TLS", "True").lower() in ("true", "1", "t", "yes")
    mail_username = os.getenv("MAIL_USERNAME", "").strip()
    mail_password = os.getenv("MAIL_PASSWORD", "").strip()
    mail_sender = os.getenv("MAIL_DEFAULT_SENDER", "").strip() or mail_username or "no-reply@carepulsehospital.org"

    # Never simulate emails in production
    if not mail_username or not mail_password:
        if _is_production_runtime():
            logger.error("Local SMTP credentials missing and simulation is disabled in production.")
            return {
                "success": False,
                "status": "failed",
                "error": "Email simulation is disabled in production.",
            }
        logger.info("[EMAIL SIMULATION] To: %s | Subject: %s", clean_to, _sanitize_header_text(subject))
        return {
            "success": True,
            "status": "simulated",
            "message": "Email simulated successfully in development mode.",
        }

    server = None
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = _sanitize_header_text(subject)
        msg["From"] = f"CarePulse Hospital <{mail_sender}>"
        msg["To"] = clean_to

        if text_content:
            msg.attach(MIMEText(text_content, "plain", "utf-8"))
        msg.attach(MIMEText(html_content, "html", "utf-8"))

        server = smtplib.SMTP(mail_server, mail_port, timeout=15)
        server.ehlo()
        if mail_use_tls:
            server.starttls()
            server.ehlo()

        server.login(mail_username, mail_password)
        server.sendmail(mail_sender, [clean_to], msg.as_string())

        logger.info("[SMTP SUCCESS] Sent '%s' to %s", _sanitize_header_text(subject), clean_to)
        return {"success": True, "status": "sent", "message": "Email sent successfully via SMTP."}

    except smtplib.SMTPAuthenticationError:
        logger.error("SMTP Authentication Failed while sending email.")
        return {"success": False, "status": "failed", "error": "SMTP authentication failed."}

    except smtplib.SMTPConnectError:
        logger.error("Could not connect to SMTP server %s:%s", mail_server, mail_port)
        return {"success": False, "status": "failed", "error": "Could not connect to SMTP server."}

    except Exception as exc:
        logger.error("Failed to send email via SMTP: %s", type(exc).__name__)
        return {"success": False, "status": "failed", "error": "Failed to send email via SMTP."}

    finally:
        if server is not None:
            try:
                server.quit()
            except Exception:
                pass


def send_otp_email(to_email: str, otp: str, full_name: str = "Patient") -> dict:
    """Send a 6-digit registration verification OTP."""
    raw_name = str(full_name or "Patient")
    raw_otp = str(otp or "")
    safe_name = html.escape(raw_name, quote=True)
    safe_otp = html.escape(raw_otp, quote=True)

    subject = "CarePulse Hospital - Verify Your Email Registration"
    preheader = "Your email verification code is valid for 5 minutes."

    body_content = f"""
      <h1 class="h1">Verify Your Email Address</h1>
      <p>Hello <strong>{safe_name}</strong>,</p>
      <p>Thank you for registering with CarePulse Hospital. To complete your account registration and secure your medical profile, please verify your email address using the One-Time Password (OTP) below:</p>

      <div style="text-align: center;">
        <div class="otp-code">{safe_otp}</div>
      </div>

      <p style="font-size: 13px; color: #64748b;">
        This OTP will expire in <strong>5 minutes</strong>. If you did not request this registration, please disregard this email.
      </p>
    """

    text_content = (
        f"Hello {raw_name},\n\n"
        f"Thank you for registering with CarePulse Hospital.\n"
        f"Your Email Verification OTP is: {raw_otp}\n\n"
        f"This code will expire in 5 minutes.\n\n"
        f"CarePulse Hospital Team"
    )

    html_email = _build_html_template("Email Verification", preheader, body_content)
    return send_email(to_email, subject, html_email, text_content)


def send_appointment_confirmation(user, appointment) -> dict:
    """Send appointment booking confirmation email."""
    subject = "Hospital Appointment Confirmation"
    preheader = f"Your appointment {appointment.appointment_code} has been successfully booked."

    doc_name = appointment.doctor.doctor_name if appointment.doctor else "Specialist Doctor"
    doc_title = doc_name if doc_name.startswith("Dr.") else f"Dr. {doc_name}"
    specialization = appointment.doctor.specialization if appointment.doctor else "General Consultation"
    patient_name = user.full_name if user else "Patient"
    apt_date = appointment.appointment_date.strftime("%d-%b-%Y") if hasattr(appointment.appointment_date, "strftime") else str(appointment.appointment_date)

    safe_patient = html.escape(str(patient_name), quote=True)
    safe_code = html.escape(str(appointment.appointment_code), quote=True)
    safe_doc = html.escape(str(doc_title), quote=True)
    safe_dept = html.escape(str(specialization), quote=True)
    safe_date = html.escape(str(apt_date), quote=True)
    safe_time = html.escape(str(appointment.appointment_time), quote=True)

    body_content = f"""
      <h1 class="h1">Appointment Successfully Booked</h1>
      <p>Hello <strong>{safe_patient}</strong>,</p>
      <p>Your hospital appointment has been successfully booked. Our medical team has received your consultation request.</p>

      <div class="card">
        <div style="font-weight: 700; color: #0284c7; font-size: 16px; margin-bottom: 12px;">Appointment Summary</div>
        <div class="detail-row">
          <span class="detail-label">Appointment ID:</span>
          <span class="detail-value" style="font-family: monospace; color: #0284c7;">{safe_code}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Patient Name:</span>
          <span class="detail-value">{safe_patient}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Doctor Name:</span>
          <span class="detail-value">{safe_doc}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Department:</span>
          <span class="detail-value">{safe_dept}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Appointment Date:</span>
          <span class="detail-value">{safe_date}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Appointment Time:</span>
          <span class="detail-value">{safe_time}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status:</span>
          <span class="detail-value"><span class="badge badge-pending">Pending Confirmation</span></span>
        </div>
      </div>

      <p style="font-size: 14px; color: #475569;">
        <strong>Instructions for Patients:</strong><br>
        Please arrive 15 minutes before your scheduled appointment time. Bring any previous medical records or diagnostic reports.
      </p>
      <p>Thank you for choosing our hospital.</p>
    """

    text_content = (
        f"Hello {patient_name},\n\n"
        f"Your hospital appointment has been successfully booked.\n\n"
        f"Appointment Details:\n"
        f"- Appointment ID: {appointment.appointment_code}\n"
        f"- Patient Name: {patient_name}\n"
        f"- Doctor Name: {doc_title}\n"
        f"- Department: {specialization}\n"
        f"- Appointment Date: {apt_date}\n"
        f"- Appointment Time: {appointment.appointment_time}\n"
        f"- Status: Pending Confirmation\n\n"
        f"Thank you for choosing our hospital.\n"
        f"CarePulse Hospital"
    )

    html_email = _build_html_template("Appointment Confirmation", preheader, body_content)
    return send_email(user.email, subject, html_email, text_content)


def send_appointment_status_email(user, appointment, previous_status: str = None) -> dict:
    """Send status change email (Confirmed, Cancelled, Completed, Updated)."""
    status_lower = appointment.status.lower()
    subject = _sanitize_header_text(f"Appointment Update - {appointment.status.capitalize()} (ID: {appointment.appointment_code})")

    doc_name = appointment.doctor.doctor_name if appointment.doctor else "Specialist Doctor"
    doc_title = doc_name if doc_name.startswith("Dr.") else f"Dr. {doc_name}"
    specialization = appointment.doctor.specialization if appointment.doctor else "General"
    patient_name = user.full_name if user else "Patient"
    apt_date = appointment.appointment_date.strftime("%d-%b-%Y") if hasattr(appointment.appointment_date, "strftime") else str(appointment.appointment_date)

    safe_patient = html.escape(str(patient_name), quote=True)
    safe_code = html.escape(str(appointment.appointment_code), quote=True)
    safe_doc = html.escape(str(doc_title), quote=True)
    safe_dept = html.escape(str(specialization), quote=True)
    safe_date = html.escape(str(apt_date), quote=True)
    safe_time = html.escape(str(appointment.appointment_time), quote=True)
    safe_status_cap = html.escape(str(appointment.status).capitalize(), quote=True)

    if status_lower == "confirmed":
        status_badge = '<span class="badge badge-confirmed">Confirmed</span>'
        status_message = "Your appointment has been officially <strong>CONFIRMED</strong> by the hospital administration. Our clinical team is expecting you."
    elif status_lower == "cancelled":
        status_badge = '<span class="badge badge-cancelled">Cancelled</span>'
        status_message = "Your appointment has been <strong>CANCELLED</strong>. If this was unexpected, please contact our help desk to reschedule."
    else:
        status_badge = f'<span class="badge badge-pending">{safe_status_cap}</span>'
        status_message = f"Your appointment status has been updated to <strong>{safe_status_cap}</strong>."

    preheader = f"Appointment {appointment.appointment_code} update: {appointment.status.capitalize()}."

    body_content = f"""
      <h1 class="h1">Appointment Status Update</h1>
      <p>Hello <strong>{safe_patient}</strong>,</p>
      <p>{status_message}</p>

      <div class="card">
        <div style="font-weight: 700; color: #0284c7; font-size: 16px; margin-bottom: 12px;">Updated Appointment Details</div>
        <div class="detail-row">
          <span class="detail-label">Appointment ID:</span>
          <span class="detail-value" style="font-family: monospace; color: #0284c7;">{safe_code}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Doctor:</span>
          <span class="detail-value">{safe_doc}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Department:</span>
          <span class="detail-value">{safe_dept}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date &amp; Time:</span>
          <span class="detail-value">{safe_date} at {safe_time}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Current Status:</span>
          <span class="detail-value">{status_badge}</span>
        </div>
      </div>

      <p>If you have any questions or need to make further adjustments, please contact our helpline.</p>
    """

    text_content = (
        f"Hello {patient_name},\n\n"
        f"Your hospital appointment ({appointment.appointment_code}) status has been updated to: {appointment.status.upper()}.\n\n"
        f"Appointment Details:\n"
        f"- Doctor: {doc_title}\n"
        f"- Date: {apt_date}\n"
        f"- Time: {appointment.appointment_time}\n"
        f"- Status: {appointment.status}\n\n"
        f"CarePulse Hospital"
    )

    html_email = _build_html_template("Appointment Status Update", preheader, body_content)
    return send_email(user.email, subject, html_email, text_content)


def send_password_reset_email(to_email: str, reset_link: str, full_name: str = "Patient") -> dict:
    """Send password reset link email."""
    raw_name = str(full_name or "Patient")
    raw_link = str(reset_link or "").strip()
    if not raw_link.startswith(("http://", "https://")) or "\r" in raw_link or "\n" in raw_link:
        return {"success": False, "status": "failed", "error": "Invalid password reset link."}

    safe_name = html.escape(raw_name, quote=True)
    safe_link = html.escape(raw_link, quote=True)

    subject = "CarePulse Hospital - Password Reset Request"
    preheader = "Follow this link to reset your account password. Valid for 15 minutes."

    body_content = f"""
      <h1 class="h1">Reset Your Account Password</h1>
      <p>Hello <strong>{safe_name}</strong>,</p>
      <p>We received a request to reset the password for your CarePulse Hospital patient account. Click the button below to choose a new password:</p>

      <div style="text-align: center; margin: 30px 0;">
        <a href="{safe_link}" class="btn">Reset My Password</a>
      </div>

      <p style="font-size: 13px; color: #64748b;">
        This password reset link is valid for <strong>15 minutes</strong> and can only be used once.<br>
        If the button above does not work, copy and paste this URL into your browser:<br>
        <a href="{safe_link}" style="color: #0284c7; word-break: break-all;">{safe_link}</a>
      </p>

      <p style="font-size: 13px; color: #64748b; margin-top: 20px;">
        If you did not make this request, you can safely ignore this email. Your current password remains unchanged.
      </p>
    """

    text_content = (
        f"Hello {raw_name},\n\n"
        f"We received a request to reset your CarePulse Hospital account password.\n\n"
        f"Click the link below to set a new password:\n"
        f"{raw_link}\n\n"
        f"This link will expire in 15 minutes.\n"
        f"If you did not request this, please disregard this email.\n\n"
        f"CarePulse Hospital"
    )

    html_email = _build_html_template("Password Reset", preheader, body_content)
    return send_email(to_email, subject, html_email, text_content)
