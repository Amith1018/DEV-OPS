"""MediCloud / carepulse-otp AWS Lambda Function.

Provides cryptographic 6-digit OTP generation and hashing utilities.
MySQL EmailOTP remains the authoritative source of truth.
"""

import json
import logging
import os
import secrets
import string
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))


def lambda_handler(event, context):
    if isinstance(event, str):
        event = json.loads(event)
    event = event or {}
    action = event.get("action", "generate")
    if action != "generate":
        return {"statusCode": 400, "body": {"message": "Unsupported action"}}

    otp_code = "".join(secrets.choice(string.digits) for _ in range(6))
    now = datetime.utcnow()
    return {
        "statusCode": 200,
        "body": {
            "otp_hash": generate_password_hash(otp_code),
            "expires_at": (now + timedelta(minutes=5)).isoformat(),
            "resend_available_at": (now + timedelta(seconds=60)).isoformat(),
        },
    }
