import os
import re
import logging
import boto3
from botocore.exceptions import BotoCoreError, ClientError
from app import db
from app.models.sms_log import SMSLog

logger = logging.getLogger(__name__)

def format_phone_number(mobile: str) -> str:
    """
    Ensure the phone number conforms to E.164 format (+[country_code][number]).
    Defaults to +91 if 10 digits are provided without a country code.
    """
    cleaned = re.sub(r'[\s\-\(\)]', '', str(mobile or ''))
    if not cleaned:
        return ""
    if cleaned.startswith('+'):
        return cleaned
    if len(cleaned) == 10 and cleaned.isdigit():
        return f"+91{cleaned}"
    if len(cleaned) > 10 and cleaned.isdigit():
        return f"+{cleaned}"
    return cleaned

def send_sms(mobile: str, message: str, user_id=None, appointment_id=None):
    """
    Send an SMS using AWS SNS via Boto3 and record the attempt in the database.
    Catches errors gracefully so the calling workflow (booking, status update) succeeds.
    """
    formatted_mobile = format_phone_number(mobile)
    aws_access_key = os.getenv("AWS_ACCESS_KEY_ID", "").strip()
    aws_secret_key = os.getenv("AWS_SECRET_ACCESS_KEY", "").strip()
    aws_region = os.getenv("AWS_REGION", "ap-south-1").strip() or "ap-south-1"
    sender_id = os.getenv("AWS_SNS_SENDER_ID", "HOSPITAL").strip()
    sns_enabled = os.getenv("AWS_SNS_ENABLED", "").strip().lower() in ("true", "1", "yes", "on")

    status = "pending"
    message_id = None
    error_detail = None

    if not formatted_mobile:
        error_detail = "Empty or invalid mobile number provided."
        status = "failed"
    elif not sns_enabled and (not aws_access_key or not aws_secret_key):
        # Development / Simulation mode when SNS is disabled and static keys are absent
        logger.info("[SMS SIMULATION] To: %s | Length: %d", formatted_mobile, len(message or ""))
        status = "simulated"
        message_id = f"sim-{os.urandom(4).hex()}"
        error_detail = "AWS SNS not enabled. SMS simulated in development mode."
    else:
        try:
            client_kwargs = {"region_name": aws_region}
            if aws_access_key and aws_secret_key:
                client_kwargs["aws_access_key_id"] = aws_access_key
                client_kwargs["aws_secret_access_key"] = aws_secret_key
            client = boto3.client("sns", **client_kwargs)

            message_attributes = {
                'AWS.SNS.SMS.SMSType': {
                    'DataType': 'String',
                    'StringValue': 'Transactional'
                }
            }
            if sender_id and len(sender_id) <= 11 and sender_id.isalnum():
                message_attributes['AWS.SNS.SMS.SenderID'] = {
                    'DataType': 'String',
                    'StringValue': sender_id
                }

            response = client.publish(
                PhoneNumber=formatted_mobile,
                Message=message,
                MessageAttributes=message_attributes
            )
            message_id = response.get('MessageId')
            status = "sent"
            logger.info(f"[AWS SNS SUCCESS] MessageId: {message_id} to {formatted_mobile}")

        except (BotoCoreError, ClientError) as e:
            error_detail = str(e)
            status = "failed"
            logger.error(f"[AWS SNS ERROR] Failed to send SMS to {formatted_mobile}: {error_detail}")
        except Exception as e:
            error_detail = f"Unexpected error: {str(e)}"
            status = "failed"
            logger.error(f"[AWS SNS UNEXPECTED ERROR] {error_detail}")

    # Persist the attempt in sms_logs table
    try:
        sms_log = SMSLog(
            user_id=user_id,
            appointment_id=appointment_id,
            mobile=formatted_mobile or mobile,
            message=message,
            delivery_status=status,
            provider_message_id=message_id,
            error_message=error_detail
        )
        db.session.add(sms_log)
        db.session.commit()
    except Exception as db_err:
        db.session.rollback()
        logger.error(f"Failed to save SMS log to database: {str(db_err)}")

    return {
        "success": status in ["sent", "simulated"],
        "delivery_status": status,
        "message_id": message_id,
        "error": error_detail
    }
