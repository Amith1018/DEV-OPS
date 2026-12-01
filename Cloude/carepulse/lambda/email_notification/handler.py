"""CarePulse Email Notification AWS Lambda Function.

Supports OTP verification emails, appointment confirmations, appointment status
updates, and password reset emails via SMTP (with optional AWS Secrets Manager
credential retrieval) or Amazon SES, plus DynamoDB idempotency deduplication.
"""

import json
import logging
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))

EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "smtp").strip().lower()  # smtp | ses
MAIL_SECRET_ARN = os.getenv("MAIL_SECRET_ARN", "").strip()
IDEMPOTENCY_TABLE = os.getenv("IDEMPOTENCY_TABLE", "").strip()
_cached_secret = None


def _get_smtp_config() -> dict:
    global _cached_secret
    config = {
        "host": os.getenv("MAIL_SERVER", "smtp.gmail.com").strip(),
        "port": int(os.getenv("MAIL_PORT", "587")),
        "use_tls": os.getenv("MAIL_USE_TLS", "True").lower() in ("true", "1", "yes"),
        "username": os.getenv("MAIL_USERNAME", "").strip(),
        "password": os.getenv("MAIL_PASSWORD", "").strip(),
        "sender": os.getenv("MAIL_DEFAULT_SENDER", "").strip(),
    }

    if MAIL_SECRET_ARN and (not config["username"] or not config["password"]):
        if _cached_secret is None:
            sm = boto3.client("secretsmanager")
            resp = sm.get_secret_value(SecretId=MAIL_SECRET_ARN)
            _cached_secret = json.loads(resp.get("SecretString", "{}"))
        config["username"] = _cached_secret.get("MAIL_USERNAME", config["username"])
        config["password"] = _cached_secret.get("MAIL_PASSWORD", config["password"])
        config["sender"] = _cached_secret.get("MAIL_DEFAULT_SENDER", config["sender"])
        config["host"] = _cached_secret.get("MAIL_SERVER", config["host"])
        config["port"] = int(_cached_secret.get("MAIL_PORT", config["port"]))

    if not config["sender"]:
        config["sender"] = config["username"] or "no-reply@carepulsehospital.org"
    return config


def _claim_idempotency(key: str) -> bool:
    """Prevent duplicate notifications when IDEMPOTENCY_TABLE is configured."""
    if not IDEMPOTENCY_TABLE or not key:
        return True
    try:
        table = boto3.resource("dynamodb").Table(IDEMPOTENCY_TABLE)
        table.put_item(
            Item={"idempotency_key": key},
            ConditionExpression="attribute_not_exists(idempotency_key)",
        )
        return True
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            logger.info("Duplicate notification suppressed for key=%s", key)
            return False
        raise


def _build_email(email_type: str, payload: dict) -> tuple[str, str, str]:
    if email_type == "otp":
        name = payload.get("full_name", "Patient")
        otp = payload["otp"]
        subject = "CarePulse Hospital - Verify Your Email Registration"
        text = f"Hello {name},\n\nYour CarePulse verification OTP is: {otp}\nValid for 5 minutes."
        html = f"<h2>Verify Your Email</h2><p>Hello <strong>{name}</strong>,</p><p>Your verification code is <strong>{otp}</strong> (valid for 5 minutes).</p>"
        return subject, text, html

    if email_type == "appointment_confirmation":
        name = payload.get("patient_name", "Patient")
        code = payload.get("appointment_code", "")
        doctor = payload.get("doctor_name", "Specialist")
        dept = payload.get("department", "General")
        apt_date = payload.get("appointment_date", "")
        apt_time = payload.get("appointment_time", "")
        subject = "Hospital Appointment Confirmation"
        text = (
            f"Hello {name},\n\nAppointment {code} booked with {doctor} ({dept}) "
            f"on {apt_date} at {apt_time}."
        )
        html = (
            f"<h2>Appointment Booked</h2><p>Hello <strong>{name}</strong>,</p>"
            f"<p>Appointment <strong>{code}</strong> with <strong>{doctor}</strong> ({dept}) "
            f"is scheduled for {apt_date} at {apt_time}.</p>"
        )
        return subject, text, html

    if email_type == "appointment_status":
        name = payload.get("patient_name", "Patient")
        code = payload.get("appointment_code", "")
        status = str(payload.get("status", "updated")).upper()
        doctor = payload.get("doctor_name", "Specialist")
        apt_date = payload.get("appointment_date", "")
        apt_time = payload.get("appointment_time", "")
        subject = f"Appointment Update - {status.title()} (ID: {code})"
        text = f"Hello {name},\n\nAppointment {code} with {doctor} on {apt_date} at {apt_time} is now {status}."
        html = (
            f"<h2>Appointment Status Update</h2><p>Hello <strong>{name}</strong>,</p>"
            f"<p>Your appointment <strong>{code}</strong> with {doctor} on {apt_date} at {apt_time} "
            f"has been updated to <strong>{status}</strong>.</p>"
        )
        return subject, text, html

    if email_type == "password_reset":
        name = payload.get("full_name", "Patient")
        reset_link = payload["reset_link"]
        subject = "CarePulse Hospital - Password Reset Request"
        text = f"Hello {name},\n\nReset your password using this link (valid 15 minutes):\n{reset_link}"
        html = (
            f"<h2>Reset Password</h2><p>Hello <strong>{name}</strong>,</p>"
            f"<p><a href='{reset_link}'>Reset My Password</a> (valid for 15 minutes).</p>"
        )
        return subject, text, html

    raise ValueError(f"Unsupported email_type: {email_type}")


def _send_via_smtp(to_email: str, subject: str, text: str, html: str) -> dict:
    cfg = _get_smtp_config()
    if not cfg["username"] or not cfg["password"]:
        raise RuntimeError("SMTP credentials not configured for email Lambda.")

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"CarePulse Hospital <{cfg['sender']}>"
    msg["To"] = to_email
    msg.attach(MIMEText(text, "plain"))
    msg.attach(MIMEText(html, "html"))

    server = smtplib.SMTP(cfg["host"], cfg["port"], timeout=15)
    try:
        server.ehlo()
        if cfg["use_tls"]:
            server.starttls()
            server.ehlo()
        server.login(cfg["username"], cfg["password"])
        server.sendmail(cfg["sender"], [to_email], msg.as_string())
    finally:
        server.quit()
    return {"success": True, "status": "sent", "provider": "smtp"}


def _send_via_ses(to_email: str, subject: str, text: str, html: str) -> dict:
    sender = os.getenv("MAIL_DEFAULT_SENDER", "no-reply@carepulsehospital.org").strip()
    ses = boto3.client("ses")
    resp = ses.send_email(
        Source=sender,
        Destination={"ToAddresses": [to_email]},
        Message={
            "Subject": {"Data": subject, "Charset": "UTF-8"},
            "Body": {
                "Text": {"Data": text, "Charset": "UTF-8"},
                "Html": {"Data": html, "Charset": "UTF-8"},
            },
        },
    )
    return {"success": True, "status": "sent", "provider": "ses", "message_id": resp.get("MessageId")}


def lambda_handler(event, context):
    # Support direct invoke or SQS event wrapper
    records = event.get("Records") if isinstance(event, dict) and "Records" in event else [{"body": event}]
    results = []

    for rec in records:
        body = rec.get("body", rec)
        payload = json.loads(body) if isinstance(body, str) else body

        to_email = str(payload.get("to_email", "")).strip()
        email_type = str(payload.get("email_type", "")).strip()
        idempotency_key = str(payload.get("idempotency_key", "")).strip()

        if not to_email or "@" not in to_email:
            raise ValueError("Invalid recipient email address.")

        if not _claim_idempotency(idempotency_key):
            results.append({"success": True, "status": "deduplicated"})
            continue

        subject, text, html = _build_email(email_type, payload)
        if EMAIL_PROVIDER == "ses":
            res = _send_via_ses(to_email, subject, text, html)
        else:
            res = _send_via_smtp(to_email, subject, text, html)
        logger.info("Dispatched email_type=%s provider=%s", email_type, res["provider"])
        results.append(res)

    return results[0] if len(results) == 1 else {"success": True, "results": results}
