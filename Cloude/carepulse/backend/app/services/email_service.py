import os
import smtplib
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime

logger = logging.getLogger(__name__)

# Base HTML wrapper for consistent medical branding
def _build_html_template(title: str, preheader: str, body_content: str) -> str:
    return f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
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
    {preheader}
  </div>
  <div class="container">
    <div class="header">
      <div class="brand">CarePulse Hospital</div>
      <div class="brand-sub">Smart Healthcare & Appointment System</div>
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
    Sends an email using Python smtplib with Gmail SMTP (TLS 587).
    If SMTP credentials are not configured, runs in simulated mode for seamless development.
    """
    mail_server = os.getenv("MAIL_SERVER", "smtp.gmail.com").strip()
    mail_port = int(os.getenv("MAIL_PORT", 587))
    mail_use_tls = os.getenv("MAIL_USE_TLS", "True").lower() in ("true", "1", "t", "yes")
    mail_username = os.getenv("MAIL_USERNAME", "").strip()
    mail_password = os.getenv("MAIL_PASSWORD", "").strip()
    mail_sender = os.getenv("MAIL_DEFAULT_SENDER", "").strip() or mail_username or "carepulse.hospital@gmail.com"

    if not to_email or "@" not in to_email:
        return {"success": False, "status": "failed", "error": "Invalid recipient email address."}

    # Simulation Mode if Gmail credentials are not set
    if not mail_username or not mail_password:
        logger.info(f"[EMAIL SIMULATION] To: {to_email} | Subject: {subject}")
        print(f"\n=======================================================")
        print(f"📧 [GMAIL SMTP SIMULATION - DEV MODE]")
        print(f"To: {to_email}")
        print(f"Subject: {subject}")
        if text_content:
            print(f"Plain Text:\n{text_content}")
        print(f"=======================================================\n")
        return {
            "success": True,
            "status": "simulated",
            "message": "Email simulated successfully in development mode."
        }

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"CarePulse Hospital <{mail_sender}>"
        msg["To"] = to_email

        # Attach text and html parts
        if text_content:
            part1 = MIMEText(text_content, "plain")
            msg.attach(part1)

        part2 = MIMEText(html_content, "html")
        msg.attach(part2)

        server = smtplib.SMTP(mail_server, mail_port, timeout=15)
        server.ehlo()
        if mail_use_tls:
            server.starttls()
            server.ehlo()

        server.login(mail_username, mail_password)
        server.sendmail(mail_sender, [to_email], msg.as_string())
        server.quit()

        logger.info(f"[GMAIL SMTP SUCCESS] Sent '{subject}' to {to_email}")
        return {"success": True, "status": "sent", "message": "Email sent successfully via Gmail SMTP."}

    except smtplib.SMTPAuthenticationError as auth_err:
        err_msg = f"Gmail SMTP Authentication Failed. Ensure you are using a 16-character Gmail App Password with 2-Step Verification: {str(auth_err)}"
        logger.error(err_msg)
        return {"success": False, "status": "failed", "error": err_msg}

    except smtplib.SMTPConnectError as conn_err:
        err_msg = f"Could not connect to SMTP server {mail_server}:{mail_port}: {str(conn_err)}"
        logger.error(err_msg)
        return {"success": False, "status": "failed", "error": err_msg}

    except Exception as e:
        err_msg = f"Failed to send email via Gmail SMTP: {str(e)}"
        logger.error(err_msg)
        return {"success": False, "status": "failed", "error": err_msg}


def send_otp_email(to_email: str, otp: str, full_name: str = "Patient") -> dict:
    """Send a 6-digit registration verification OTP."""
    subject = "CarePulse Hospital - Verify Your Email Registration"
    preheader = f"Your email verification code is {otp}. Valid for 5 minutes."

    body_content = f"""
      <h1 class="h1">Verify Your Email Address</h1>
      <p>Hello <strong>{full_name}</strong>,</p>
      <p>Thank you for registering with CarePulse Hospital. To complete your account registration and secure your medical profile, please verify your email address using the One-Time Password (OTP) below:</p>
      
      <div style="text-align: center;">
        <div class="otp-code">{otp}</div>
      </div>

      <p style="font-size: 13px; color: #64748b;">
        ⏱️ This OTP will expire in <strong>5 minutes</strong>. If you did not request this registration, please disregard this email.
      </p>
    """

    text_content = (
        f"Hello {full_name},\n\n"
        f"Thank you for registering with CarePulse Hospital.\n"
        f"Your Email Verification OTP is: {otp}\n\n"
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

    body_content = f"""
      <h1 class="h1">Appointment Successfully Booked</h1>
      <p>Hello <strong>{patient_name}</strong>,</p>
      <p>Your hospital appointment has been successfully booked. Our medical team has received your consultation request.</p>

      <div class="card">
        <div style="font-weight: 700; color: #0284c7; font-size: 16px; margin-bottom: 12px;">Appointment Summary</div>
        <div class="detail-row">
          <span class="detail-label">Appointment ID:</span>
          <span class="detail-value" style="font-family: monospace; color: #0284c7;">{appointment.appointment_code}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Patient Name:</span>
          <span class="detail-value">{patient_name}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Doctor Name:</span>
          <span class="detail-value">{doc_title}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Department:</span>
          <span class="detail-value">{specialization}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Appointment Date:</span>
          <span class="detail-value">{apt_date}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Appointment Time:</span>
          <span class="detail-value">{appointment.appointment_time}</span>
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
    """Send status change email (Confirmed, Cancelled, Updated)."""
    status_lower = appointment.status.lower()
    subject = f"Appointment Update - {appointment.status.capitalize()} (ID: {appointment.appointment_code})"

    doc_name = appointment.doctor.doctor_name if appointment.doctor else "Specialist Doctor"
    doc_title = doc_name if doc_name.startswith("Dr.") else f"Dr. {doc_name}"
    patient_name = user.full_name if user else "Patient"
    apt_date = appointment.appointment_date.strftime("%d-%b-%Y") if hasattr(appointment.appointment_date, "strftime") else str(appointment.appointment_date)

    if status_lower == "confirmed":
        status_badge = '<span class="badge badge-confirmed">Confirmed</span>'
        status_message = "Your appointment has been officially <strong>CONFIRMED</strong> by the hospital administration. Our clinical team is expecting you."
    elif status_lower == "cancelled":
        status_badge = '<span class="badge badge-cancelled">Cancelled</span>'
        status_message = "Your appointment has been <strong>CANCELLED</strong>. If this was unexpected, please contact our help desk to reschedule."
    else:
        status_badge = f'<span class="badge badge-pending">{appointment.status.capitalize()}</span>'
        status_message = f"Your appointment status has been updated to <strong>{appointment.status.capitalize()}</strong>."

    preheader = f"Appointment {appointment.appointment_code} update: {appointment.status.capitalize()}."

    body_content = f"""
      <h1 class="h1">Appointment Status Update</h1>
      <p>Hello <strong>{patient_name}</strong>,</p>
      <p>{status_message}</p>

      <div class="card">
        <div style="font-weight: 700; color: #0284c7; font-size: 16px; margin-bottom: 12px;">Updated Appointment Details</div>
        <div class="detail-row">
          <span class="detail-label">Appointment ID:</span>
          <span class="detail-value" style="font-family: monospace; color: #0284c7;">{appointment.appointment_code}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Doctor:</span>
          <span class="detail-value">{doc_title}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Department:</span>
          <span class="detail-value">{appointment.doctor.specialization if appointment.doctor else 'General'}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date & Time:</span>
          <span class="detail-value">{apt_date} at {appointment.appointment_time}</span>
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
    subject = "CarePulse Hospital - Password Reset Request"
    preheader = "Follow this link to reset your account password. Valid for 15 minutes."

    body_content = f"""
      <h1 class="h1">Reset Your Account Password</h1>
      <p>Hello <strong>{full_name}</strong>,</p>
      <p>We received a request to reset the password for your CarePulse Hospital patient account. Click the button below to choose a new password:</p>

      <div style="text-align: center; margin: 30px 0;">
        <a href="{reset_link}" class="btn">Reset My Password</a>
      </div>

      <p style="font-size: 13px; color: #64748b;">
        ⏱️ This password reset link is valid for <strong>15 minutes</strong> and can only be used once.<br>
        If the button above does not work, copy and paste this URL into your browser:<br>
        <a href="{reset_link}" style="color: #0284c7; word-break: break-all;">{reset_link}</a>
      </p>

      <p style="font-size: 13px; color: #64748b; margin-top: 20px;">
        🔒 If you did not make this request, you can safely ignore this email. Your current password remains unchanged.
      </p>
    """

    text_content = (
        f"Hello {full_name},\n\n"
        f"We received a request to reset your CarePulse Hospital account password.\n\n"
        f"Click the link below to set a new password:\n"
        f"{reset_link}\n\n"
        f"This link will expire in 15 minutes.\n"
        f"If you did not request this, please disregard this email.\n\n"
        f"CarePulse Hospital"
    )

    html_email = _build_html_template("Password Reset", preheader, body_content)
    return send_email(to_email, subject, html_email, text_content)
