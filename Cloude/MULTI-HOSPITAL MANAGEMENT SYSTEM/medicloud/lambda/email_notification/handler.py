"""MediCloud / carepulse-email-notification AWS Lambda Function.

Sends transactional healthcare emails (otp, appointment_confirmation,
appointment_status, password_reset) strictly via SMTP STARTTLS using credentials
fetched from AWS Secrets Manager (MAIL_SECRET_ARN). Never uses Amazon SES and
never logs passwords, OTPs, or reset tokens.
"""

import html
import json
import logging
import os
import re
import smtplib
import time
import uuid
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
SUPPORTED_EMAIL_TYPES = {
    "otp",
    "welcome",
    "appointment_confirmation",
    "appointment_status",
    "password_reset",
}

_cached_secrets: dict[str, dict] = {}
_sent_idempotency_keys: set[str] = set()


def _parse_bool(value, default: bool = True) -> bool:
    if value is None or value == "":
        return default
    return str(value).strip().lower() in ("true", "1", "t", "yes", "on")


def _is_valid_email(address: str) -> bool:
    if not address or "\r" in address or "\n" in address:
        return False
    return bool(EMAIL_REGEX.match(address.strip()))


def _sanitize_header(value: str) -> str:
    return str(value or "").replace("\r", " ").replace("\n", " ").strip()


def _load_secret(secret_arn: str) -> dict:
    if secret_arn in _cached_secrets:
        return _cached_secrets[secret_arn]
    region = os.getenv("AWS_REGION", "ap-south-1").strip()
    sm = boto3.client("secretsmanager", region_name=region)
    resp = sm.get_secret_value(SecretId=secret_arn)
    secret_str = resp.get("SecretString")
    if not secret_str:
        raise RuntimeError("Secrets Manager SecretString is empty.")
    parsed = json.loads(secret_str)
    if not isinstance(parsed, dict):
        raise RuntimeError("Secrets Manager SecretString must be JSON.")
    _cached_secrets[secret_arn] = parsed
    return parsed


def _get_smtp_config() -> dict:
    provider = os.getenv("EMAIL_PROVIDER", "smtp").strip().lower()
    if provider != "smtp":
        raise RuntimeError(f"Unsupported EMAIL_PROVIDER '{provider}'. Only 'smtp' is permitted.")

    config = {
        "host": os.getenv("MAIL_SERVER", "smtp.gmail.com").strip() or "smtp.gmail.com",
        "port": int(os.getenv("MAIL_PORT", "587").strip() or "587"),
        "use_tls": _parse_bool(os.getenv("MAIL_USE_TLS", "True"), default=True),
        "username": os.getenv("MAIL_USERNAME", "").strip(),
        "password": os.getenv("MAIL_PASSWORD", "").strip(),
        "sender": os.getenv("MAIL_DEFAULT_SENDER", "").strip(),
    }

    secret_arn = os.getenv("MAIL_SECRET_ARN", "").strip()
    if secret_arn:
        secret_data = _load_secret(secret_arn)
        for src_key, dst_key in (
            ("MAIL_USERNAME", "username"),
            ("MAIL_PASSWORD", "password"),
            ("MAIL_DEFAULT_SENDER", "sender"),
            ("MAIL_SERVER", "host"),
        ):
            if secret_data.get(src_key):
                config[dst_key] = str(secret_data[src_key]).strip()
        if secret_data.get("MAIL_PORT") not in (None, ""):
            config["port"] = int(str(secret_data["MAIL_PORT"]).strip())
        if secret_data.get("MAIL_USE_TLS") not in (None, ""):
            config["use_tls"] = _parse_bool(secret_data["MAIL_USE_TLS"], default=config["use_tls"])

    if not config["sender"]:
        config["sender"] = config["username"]

    if not config["username"] or not config["password"]:
        raise RuntimeError("SMTP credentials are missing from Secrets Manager / environment.")

    return config


def _render_email(email_type: str, data: dict) -> tuple[str, str, str]:
    brand = html.escape(str(data.get("brand_name") or "MediCloud"))

    if email_type == "otp":
        name = html.escape(str(data.get("full_name") or "Patient"))
        otp = html.escape(str(data.get("otp") or ""))
        expiry = int(data.get("expiry_minutes") or 5)
        subject = f"{brand} - Email Verification OTP"
        text = f"Hello {name}, your {brand} verification code is {otp}. Expires in {expiry} minutes."
        body_html = (
            f"<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px'>"
            f"<h2 style='color:#0066cc;margin-top:0'>{brand} Verification</h2>"
            f"<p>Hello {name},</p>"
            f"<p>Use the verification code below to activate your account:</p>"
            f"<div style='font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 20px;background:#f0f7ff;color:#003870;border-radius:8px;text-align:center'>{otp}</div>"
            f"<p style='color:#475569;font-size:13px'>This code expires in {expiry} minutes. Never share it with anyone.</p>"
            f"</div>"
        )
        return subject, text, body_html

    if email_type == "welcome":
        user_name = html.escape(str(data.get("user_name") or "there"))
        raw_name = str(data.get("user_name") or "there")
        subject = "Welcome to MediCloud! 🏥"
        text = (
            f"Hi {raw_name}! 👋\n\n"
            "Welcome to MediCloud!\n\n"
            "Your account is ready. We're here to make healthcare easier and smarter.\n\n"
            "💙 Stay Healthy, Stay Safe!\n\n"
            "Team MediCloud"
        )
        body_html = (
            "<div style='background:#f1f5f9;padding:24px 12px;font-family:Arial,sans-serif'>"
            "<div style='max-width:560px;margin:auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0'>"
            "<div style='background:linear-gradient(135deg,#0066cc,#00b4d8);padding:26px 24px;text-align:center;color:#fff'>"
            "<div style='font-size:26px'>🏥</div>"
            "<h2 style='margin:6px 0 0;color:#fff'>Welcome to MediCloud!</h2></div>"
            "<div style='padding:26px 24px;color:#1e293b;line-height:1.65'>"
            f"<p style='font-size:17px;font-weight:700;margin-top:0'>Hi {user_name}! 👋</p>"
            "<p>Welcome to <strong>MediCloud</strong>!</p>"
            "<p style='color:#475569'>Your account is ready. We're here to make healthcare easier and smarter.</p>"
            "<div style='background:#f0f7ff;border-left:4px solid #0066cc;border-radius:8px;padding:14px 16px;margin:18px 0;font-weight:600;color:#003870'>💙 Stay Healthy, Stay Safe!</div>"
            "<p style='font-weight:700;margin-bottom:0'>Team MediCloud</p>"
            "</div></div></div>"
        )
        return subject, text, body_html

    if email_type == "password_reset":
        name = html.escape(str(data.get("full_name") or "User"))
        reset_url = html.escape(str(data.get("reset_url") or ""))
        expiry = int(data.get("expiry_minutes") or 15)
        subject = f"{brand} - Password Reset Request"
        text = f"Hello {name}, reset your {brand} password (valid {expiry} minutes): {reset_url}"
        body_html = (
            f"<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px'>"
            f"<h2 style='color:#0066cc;margin-top:0'>{brand} Password Reset</h2>"
            f"<p>Hello {name},</p>"
            f"<p>Click the button below to set a new password (valid for {expiry} minutes):</p>"
            f"<p><a href='{reset_url}' style='display:inline-block;padding:12px 22px;background:#0066cc;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600'>Reset Password</a></p>"
            f"<p style='color:#64748b;font-size:12px'>If you did not request this, you can safely ignore this email.</p>"
            f"</div>"
        )
        return subject, text, body_html

    if email_type == "appointment_confirmation":
        patient_name = html.escape(str(data.get("patient_name") or "Patient"))
        code = html.escape(str(data.get("appointment_code") or ""))
        hospital_name = html.escape(str(data.get("hospital_name") or "MediCloud Hospital"))
        doctor_name = html.escape(str(data.get("doctor_name") or "Doctor"))
        apt_date = html.escape(str(data.get("appointment_date") or ""))
        apt_time = html.escape(str(data.get("appointment_time") or ""))
        status = html.escape(str(data.get("status") or "pending"))
        subject = f"{brand} Appointment Booked ({code})"
        text = (
            f"Hello {patient_name}, your appointment {code} at {hospital_name} with {doctor_name} "
            f"on {apt_date} at {apt_time} has been received (status: {status})."
        )
        body_html = (
            f"<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px'>"
            f"<h2 style='color:#0066cc;margin-top:0'>{brand} Appointment Confirmation</h2>"
            f"<p>Hello {patient_name},</p>"
            f"<p><strong>Appointment Code:</strong> {code}<br>"
            f"<strong>Hospital:</strong> {hospital_name}<br>"
            f"<strong>Doctor:</strong> {doctor_name}<br>"
            f"<strong>Date & Time:</strong> {apt_date} at {apt_time}<br>"
            f"<strong>Status:</strong> {status.title()}</p>"
            f"</div>"
        )
        return subject, text, body_html

    # appointment_status
    patient_name = html.escape(str(data.get("patient_name") or "Patient"))
    code = html.escape(str(data.get("appointment_code") or ""))
    hospital_name = html.escape(str(data.get("hospital_name") or "MediCloud Hospital"))
    status = html.escape(str(data.get("status") or "updated"))
    reason = html.escape(str(data.get("reason") or ""))
    subject = _sanitize_header(data.get("subject") or f"{brand} Update ({code}: {status.title()})")
    text = f"Hello {patient_name}, update for {code} at {hospital_name}: status is {status}. {reason}".strip()
    body_html = (
        f"<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px'>"
        f"<h2 style='color:#0066cc;margin-top:0'>{brand} Status Notification</h2>"
        f"<p>Hello {patient_name},</p>"
        f"<p><strong>Reference:</strong> {code}<br>"
        f"<strong>Hospital:</strong> {hospital_name}<br>"
        f"<strong>Status:</strong> {status.title()}</p>"
        + (f"<p><strong>Details:</strong> {reason}</p>" if reason else "")
        + "</div>"
    )
    return subject, text, body_html


def _send_smtp(config: dict, to_email: str, subject: str, text_body: str, html_body: str) -> str:
    msg_id = f"<{uuid.uuid4()}@medicloud.health>"
    msg = MIMEMultipart("alternative")
    msg["Subject"] = _sanitize_header(subject)
    msg["From"] = _sanitize_header(config["sender"])
    msg["To"] = _sanitize_header(to_email)
    msg["Message-ID"] = msg_id
    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    with smtplib.SMTP(config["host"], config["port"], timeout=15) as server:
        server.ehlo()
        if config["use_tls"]:
            server.starttls()
            server.ehlo()
        server.login(config["username"], config["password"])
        server.send_message(msg)
    return msg_id


def lambda_handler(event, context):
    if isinstance(event, str):
        event = json.loads(event)
    event = event or {}

    email_type = str(event.get("email_type", "")).strip()
    to_email = str(event.get("to_email", "")).strip()
    data = event.get("data") or {}
    idempotency_key = event.get("idempotency_key")

    if email_type not in SUPPORTED_EMAIL_TYPES:
        return {
            "statusCode": 400,
            "body": {"delivered": False, "sent": False, "message": f"Unsupported email_type '{email_type}'."},
        }

    if not _is_valid_email(to_email):
        return {
            "statusCode": 400,
            "body": {"delivered": False, "sent": False, "message": "Invalid recipient email address."},
        }

    if idempotency_key and idempotency_key in _sent_idempotency_keys:
        logger.info("Skipping duplicate email for idempotency_key=%s type=%s", idempotency_key, email_type)
        return {
            "statusCode": 200,
            "body": {"delivered": True, "sent": True, "deduplicated": True, "message": "Already delivered."},
        }

    try:
        smtp_config = _get_smtp_config()
        subject, text_body, html_body = _render_email(email_type, data)
    except (RuntimeError, BotoCoreError, ClientError, ValueError) as exc:
        logger.error("Configuration error for email_type=%s: %s", email_type, type(exc).__name__)
        return {
            "statusCode": 500,
            "body": {"delivered": False, "sent": False, "message": "Email configuration or Secrets Manager error."},
        }

    last_error = None
    for attempt in range(1, 4):
        try:
            msg_id = _send_smtp(smtp_config, to_email, subject, text_body, html_body)
            if idempotency_key:
                _sent_idempotency_keys.add(str(idempotency_key))
            logger.info("SMTP email delivered type=%s recipient=%s attempt=%s", email_type, to_email, attempt)
            return {
                "statusCode": 200,
                "body": {
                    "delivered": True,
                    "sent": True,
                    "message_id": msg_id,
                    "message": "Email delivered via SMTP STARTTLS.",
                },
            }
        except (smtplib.SMTPException, OSError) as exc:
            last_error = type(exc).__name__
            logger.warning("SMTP send attempt %s failed (%s) for type=%s", attempt, last_error, email_type)
            if attempt < 3:
                time.sleep(0.5 * attempt)

    return {
        "statusCode": 502,
        "body": {
            "delivered": False,
            "sent": False,
            "message": f"SMTP delivery failed after retries ({last_error}).",
        },
    }
