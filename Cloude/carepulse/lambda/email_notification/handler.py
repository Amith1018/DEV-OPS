"""CarePulse Email Notification AWS Lambda Function.

Dispatches OTP verification emails, appointment confirmations, appointment status
updates, and password reset emails strictly via SMTP (with AWS Secrets Manager
credential retrieval via MAIL_SECRET_ARN) and optional DynamoDB idempotency
deduplication. Never logs OTP values, SMTP passwords, or reset tokens.
"""

import html
import json
import logging
import os
import re
import smtplib
import time
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import parseaddr

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
SUPPORTED_EMAIL_TYPES = {
    "otp",
    "appointment_confirmation",
    "appointment_status",
    "password_reset",
}

_cached_secrets: dict[str, dict] = {}


def _is_valid_email(address: str) -> bool:
    if not address or "\r" in address or "\n" in address:
        return False
    return bool(EMAIL_REGEX.match(address.strip()))


def _sanitize_header_text(value: str) -> str:
    return str(value or "").replace("\r", " ").replace("\n", " ").strip()


def _parse_bool(value, default: bool = True) -> bool:
    if value is None or value == "":
        return default
    return str(value).strip().lower() in ("true", "1", "t", "yes", "on")


def _load_secret(secret_arn: str) -> dict:
    if secret_arn in _cached_secrets:
        return _cached_secrets[secret_arn]

    region = os.getenv("AWS_REGION", "").strip()
    sm = boto3.client("secretsmanager", region_name=region) if region else boto3.client("secretsmanager")
    resp = sm.get_secret_value(SecretId=secret_arn)
    secret_str = resp.get("SecretString")
    if not secret_str:
        raise RuntimeError("Secrets Manager secret does not contain a SecretString payload.")
    parsed = json.loads(secret_str)
    if not isinstance(parsed, dict):
        raise RuntimeError("Secrets Manager SecretString must be a JSON object.")
    _cached_secrets[secret_arn] = parsed
    return parsed


def _get_smtp_config() -> dict:
    secret_arn = os.getenv("MAIL_SECRET_ARN", "").strip()
    raw_port = os.getenv("MAIL_PORT", "587").strip() or "587"
    config = {
        "host": os.getenv("MAIL_SERVER", "smtp.gmail.com").strip() or "smtp.gmail.com",
        "port": int(raw_port),
        "use_tls": _parse_bool(os.getenv("MAIL_USE_TLS", "True"), default=True),
        "username": os.getenv("MAIL_USERNAME", "").strip(),
        "password": os.getenv("MAIL_PASSWORD", "").strip(),
        "sender": os.getenv("MAIL_DEFAULT_SENDER", "").strip(),
    }

    if secret_arn:
        secret_data = _load_secret(secret_arn)
        if secret_data.get("MAIL_USERNAME"):
            config["username"] = str(secret_data["MAIL_USERNAME"]).strip()
        if secret_data.get("MAIL_PASSWORD"):
            config["password"] = str(secret_data["MAIL_PASSWORD"]).strip()
        if secret_data.get("MAIL_DEFAULT_SENDER"):
            config["sender"] = str(secret_data["MAIL_DEFAULT_SENDER"]).strip()
        if secret_data.get("MAIL_SERVER"):
            config["host"] = str(secret_data["MAIL_SERVER"]).strip()
        if secret_data.get("MAIL_PORT") not in (None, ""):
            config["port"] = int(str(secret_data["MAIL_PORT"]).strip())
        if secret_data.get("MAIL_USE_TLS") not in (None, ""):
            config["use_tls"] = _parse_bool(secret_data["MAIL_USE_TLS"], default=config["use_tls"])

    if not config["sender"]:
        config["sender"] = config["username"]

    return config


def _get_dynamodb_table(table_name: str):
    region = os.getenv("AWS_REGION", "").strip()
    ddb = boto3.resource("dynamodb", region_name=region) if region else boto3.resource("dynamodb")
    return ddb.Table(table_name)


def _claim_idempotency(key: str) -> bool:
    """Prevent duplicate notifications when IDEMPOTENCY_TABLE is configured."""
    table_name = os.getenv("IDEMPOTENCY_TABLE", "").strip()
    if not table_name or not key:
        return True
    try:
        table = _get_dynamodb_table(table_name)
        table.put_item(
            Item={
                "idempotency_key": key,
                "expires_at": int(time.time()) + 86400,
            },
            ConditionExpression="attribute_not_exists(idempotency_key)",
        )
        return True
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            logger.info("Duplicate notification suppressed for key=%s", key)
            return False
        raise


def _release_idempotency(key: str) -> None:
    """Release an idempotency claim when SMTP delivery fails so retries can send."""
    table_name = os.getenv("IDEMPOTENCY_TABLE", "").strip()
    if not table_name or not key:
        return
    try:
        table = _get_dynamodb_table(table_name)
        table.delete_item(Key={"idempotency_key": key})
    except (BotoCoreError, ClientError) as exc:
        logger.warning("Failed to release idempotency key=%s: %s", key, type(exc).__name__)


def _wrap_html_template(title: str, preheader: str, body_content: str) -> str:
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
      border: 1px solid #e2e8f0;
    }}
    .header {{
      background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
      padding: 28px 24px;
      text-align: center;
      color: #ffffff;
    }}
    .brand {{
      font-size: 24px;
      font-weight: 800;
      margin: 0;
    }}
    .brand-sub {{
      font-size: 12px;
      opacity: 0.9;
      margin-top: 4px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }}
    .content {{
      padding: 32px 28px;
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
      padding: 18px;
      margin: 20px 0;
    }}
    .detail-row {{
      padding: 6px 0;
      border-bottom: 1px solid #e0f2fe;
      font-size: 14px;
    }}
    .detail-row:last-child {{
      border-bottom: none;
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
      margin: 18px 0;
      border: 1px dashed #0284c7;
    }}
    .btn {{
      display: inline-block;
      background: #0284c7;
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 600;
      font-size: 15px;
      padding: 12px 26px;
      border-radius: 8px;
      margin: 16px 0;
    }}
    .footer {{
      background: #f8fafc;
      padding: 20px 28px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 12px;
      color: #64748b;
    }}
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
      <p style="margin: 0;">This is an automated clinical notification. Please do not reply directly to this email.</p>
    </div>
  </div>
</body>
</html>
"""


def _build_email(email_type: str, payload: dict) -> tuple[str, str, str]:
    if email_type == "otp":
        raw_name = str(payload.get("full_name") or "Patient").strip() or "Patient"
        raw_otp = str(payload.get("otp") or "").strip()
        if not raw_otp:
            raise ValueError("Missing OTP code for otp email.")

        safe_name = html.escape(raw_name, quote=True)
        safe_otp = html.escape(raw_otp, quote=True)

        subject = "CarePulse Hospital - Verify Your Email Registration"
        preheader = "Your CarePulse email verification code is valid for 5 minutes."
        text = (
            f"Hello {raw_name},\n\n"
            f"Thank you for registering with CarePulse Hospital.\n"
            f"Your Email Verification OTP is: {raw_otp}\n\n"
            f"This code will expire in 5 minutes.\n\n"
            f"CarePulse Hospital Team"
        )
        body = (
            f'<h1 class="h1">Verify Your Email Address</h1>'
            f"<p>Hello <strong>{safe_name}</strong>,</p>"
            f"<p>Thank you for registering with CarePulse Hospital. Please use the One-Time Password (OTP) below to verify your email address:</p>"
            f'<div style="text-align:center;"><div class="otp-code">{safe_otp}</div></div>'
            f'<p style="font-size:13px;color:#64748b;">This OTP will expire in <strong>5 minutes</strong>. If you did not request this registration, please disregard this email.</p>'
        )
        return subject, text, _wrap_html_template("Email Verification", preheader, body)

    if email_type == "appointment_confirmation":
        raw_name = str(payload.get("patient_name") or payload.get("full_name") or "Patient").strip() or "Patient"
        raw_code = str(payload.get("appointment_code") or "").strip()
        raw_doctor = str(payload.get("doctor_name") or "Specialist Doctor").strip()
        raw_dept = str(payload.get("department") or "General Consultation").strip()
        raw_date = str(payload.get("appointment_date") or "").strip()
        raw_time = str(payload.get("appointment_time") or "").strip()
        raw_status = str(payload.get("status") or "Pending Confirmation").strip()

        safe_name = html.escape(raw_name, quote=True)
        safe_code = html.escape(raw_code, quote=True)
        safe_doctor = html.escape(raw_doctor, quote=True)
        safe_dept = html.escape(raw_dept, quote=True)
        safe_date = html.escape(raw_date, quote=True)
        safe_time = html.escape(raw_time, quote=True)
        safe_status = html.escape(raw_status.replace("_", " ").title(), quote=True)

        subject = "Hospital Appointment Confirmation"
        preheader = f"Appointment {raw_code} has been booked."
        text = (
            f"Hello {raw_name},\n\n"
            f"Your hospital appointment has been successfully booked.\n\n"
            f"Appointment Details:\n"
            f"- Appointment ID: {raw_code}\n"
            f"- Patient Name: {raw_name}\n"
            f"- Doctor Name: {raw_doctor}\n"
            f"- Department: {raw_dept}\n"
            f"- Appointment Date: {raw_date}\n"
            f"- Appointment Time: {raw_time}\n"
            f"- Status: {raw_status}\n\n"
            f"Thank you for choosing CarePulse Hospital."
        )
        body = (
            f'<h1 class="h1">Appointment Successfully Booked</h1>'
            f"<p>Hello <strong>{safe_name}</strong>,</p>"
            f"<p>Your hospital appointment has been successfully booked. Here are your appointment details:</p>"
            f'<div class="card">'
            f'<div class="detail-row"><strong>Appointment ID:</strong> {safe_code}</div>'
            f'<div class="detail-row"><strong>Patient Name:</strong> {safe_name}</div>'
            f'<div class="detail-row"><strong>Doctor Name:</strong> {safe_doctor}</div>'
            f'<div class="detail-row"><strong>Department:</strong> {safe_dept}</div>'
            f'<div class="detail-row"><strong>Appointment Date:</strong> {safe_date}</div>'
            f'<div class="detail-row"><strong>Appointment Time:</strong> {safe_time}</div>'
            f'<div class="detail-row"><strong>Status:</strong> {safe_status}</div>'
            f"</div>"
            f'<p style="font-size:14px;color:#475569;">Please arrive 15 minutes before your scheduled appointment time.</p>'
        )
        return subject, text, _wrap_html_template("Appointment Confirmation", preheader, body)

    if email_type == "appointment_status":
        raw_name = str(payload.get("patient_name") or payload.get("full_name") or "Patient").strip() or "Patient"
        raw_code = str(payload.get("appointment_code") or "").strip()
        raw_status = str(payload.get("status") or "updated").strip()
        raw_doctor = str(payload.get("doctor_name") or "Specialist Doctor").strip()
        raw_dept = str(payload.get("department") or "General").strip()
        raw_date = str(payload.get("appointment_date") or "").strip()
        raw_time = str(payload.get("appointment_time") or "").strip()

        status_upper = raw_status.upper()
        status_title = raw_status.title()

        safe_name = html.escape(raw_name, quote=True)
        safe_code = html.escape(raw_code, quote=True)
        safe_status = html.escape(status_upper, quote=True)
        safe_doctor = html.escape(raw_doctor, quote=True)
        safe_dept = html.escape(raw_dept, quote=True)
        safe_date = html.escape(raw_date, quote=True)
        safe_time = html.escape(raw_time, quote=True)

        subject = _sanitize_header_text(f"Appointment Update - {status_title} (ID: {raw_code})")
        preheader = f"Appointment {raw_code} status is now {status_title}."
        text = (
            f"Hello {raw_name},\n\n"
            f"Your hospital appointment ({raw_code}) status has been updated to: {status_upper}.\n\n"
            f"Appointment Details:\n"
            f"- Appointment ID: {raw_code}\n"
            f"- Doctor: {raw_doctor}\n"
            f"- Department: {raw_dept}\n"
            f"- Date: {raw_date}\n"
            f"- Time: {raw_time}\n"
            f"- Updated Status: {status_upper}\n\n"
            f"CarePulse Hospital"
        )
        body = (
            f'<h1 class="h1">Appointment Status Update</h1>'
            f"<p>Hello <strong>{safe_name}</strong>,</p>"
            f"<p>Your appointment <strong>{safe_code}</strong> status has been updated to <strong>{safe_status}</strong>.</p>"
            f'<div class="card">'
            f'<div class="detail-row"><strong>Appointment ID:</strong> {safe_code}</div>'
            f'<div class="detail-row"><strong>Doctor:</strong> {safe_doctor}</div>'
            f'<div class="detail-row"><strong>Department:</strong> {safe_dept}</div>'
            f'<div class="detail-row"><strong>Date &amp; Time:</strong> {safe_date} at {safe_time}</div>'
            f'<div class="detail-row"><strong>Updated Status:</strong> {safe_status}</div>'
            f"</div>"
        )
        return subject, text, _wrap_html_template("Appointment Status Update", preheader, body)

    if email_type == "password_reset":
        raw_name = str(payload.get("full_name") or "Patient").strip() or "Patient"
        raw_link = str(payload.get("reset_link") or "").strip()
        if not raw_link.startswith(("http://", "https://")) or "\r" in raw_link or "\n" in raw_link:
            raise ValueError("Invalid password reset link.")

        safe_name = html.escape(raw_name, quote=True)
        safe_link = html.escape(raw_link, quote=True)

        subject = "CarePulse Hospital - Password Reset Request"
        preheader = "Use this link to reset your password. Valid for 15 minutes."
        text = (
            f"Hello {raw_name},\n\n"
            f"We received a request to reset your CarePulse Hospital account password.\n\n"
            f"Reset your password using this link (valid for 15 minutes):\n"
            f"{raw_link}\n\n"
            f"If you did not request this, you can safely ignore this email.\n\n"
            f"CarePulse Hospital"
        )
        body = (
            f'<h1 class="h1">Reset Your Account Password</h1>'
            f"<p>Hello <strong>{safe_name}</strong>,</p>"
            f"<p>We received a request to reset the password for your CarePulse Hospital account. Click the button below to choose a new password:</p>"
            f'<div style="text-align:center;"><a href="{safe_link}" class="btn">Reset My Password</a></div>'
            f'<p style="font-size:13px;color:#64748b;">This link is valid for <strong>15 minutes</strong> and can only be used once. If the button does not work, copy this URL into your browser:<br>'
            f'<a href="{safe_link}" style="color:#0284c7;word-break:break-all;">{safe_link}</a></p>'
            f'<p style="font-size:13px;color:#64748b;">If you did not request this, you can safely ignore this email.</p>'
        )
        return subject, text, _wrap_html_template("Password Reset", preheader, body)

    raise ValueError(f"Unsupported email_type: {email_type}")


def _send_via_smtp(to_email: str, subject: str, text: str, html_body: str) -> dict:
    cfg = _get_smtp_config()
    if not cfg["host"] or cfg["port"] <= 0:
        raise RuntimeError("Invalid SMTP server host or port configuration.")
    if not cfg["username"] or not cfg["password"]:
        raise RuntimeError("SMTP credentials not configured for email Lambda.")

    sender_name, sender_addr = parseaddr(cfg["sender"])
    sender_addr = sender_addr.strip().lower()
    if not _is_valid_email(sender_addr):
        raise RuntimeError("Invalid SMTP sender email configuration.")

    display_name = _sanitize_header_text(sender_name) or "CarePulse Hospital"
    msg = MIMEMultipart("alternative")
    msg["Subject"] = _sanitize_header_text(subject)
    msg["From"] = f"{display_name} <{sender_addr}>"
    msg["To"] = to_email
    msg.attach(MIMEText(text, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    server = smtplib.SMTP(cfg["host"], cfg["port"], timeout=15)
    try:
        server.ehlo()
        if cfg["use_tls"]:
            server.starttls()
            server.ehlo()
        server.login(cfg["username"], cfg["password"])
        server.sendmail(sender_addr, [to_email], msg.as_string())
    finally:
        try:
            server.quit()
        except Exception:
            pass

    return {"success": True, "status": "sent", "provider": "smtp"}


def lambda_handler(event, context):
    email_provider = os.getenv("EMAIL_PROVIDER", "smtp").strip().lower() or "smtp"
    if email_provider != "smtp":
        raise ValueError(f"Unsupported EMAIL_PROVIDER '{email_provider}'. Only 'smtp' is supported.")

    # Support direct invoke or SQS event wrapper
    records = event.get("Records") if isinstance(event, dict) and "Records" in event else [{"body": event}]
    results = []

    for rec in records:
        body = rec.get("body", rec) if isinstance(rec, dict) else rec
        payload = json.loads(body) if isinstance(body, str) else body
        if not isinstance(payload, dict):
            raise ValueError("Invalid email event payload.")

        to_email = str(payload.get("to_email", "")).strip().lower()
        email_type = str(payload.get("email_type", "")).strip()
        idempotency_key = str(payload.get("idempotency_key", "")).strip()

        if not _is_valid_email(to_email):
            raise ValueError("Invalid recipient email address.")
        if email_type not in SUPPORTED_EMAIL_TYPES:
            raise ValueError(f"Unsupported email_type: {email_type}")

        if not _claim_idempotency(idempotency_key):
            results.append({"success": True, "status": "deduplicated"})
            continue

        subject, text, html_body = _build_email(email_type, payload)
        try:
            res = _send_via_smtp(to_email, subject, text, html_body)
        except Exception as exc:
            _release_idempotency(idempotency_key)
            logger.error(
                "SMTP dispatch failed for email_type=%s idempotency_key=%s error_type=%s",
                email_type,
                idempotency_key or "none",
                type(exc).__name__,
            )
            raise

        logger.info("Dispatched email_type=%s provider=%s", email_type, res["provider"])
        results.append(res)

    return results[0] if len(results) == 1 else {"success": True, "results": results}
