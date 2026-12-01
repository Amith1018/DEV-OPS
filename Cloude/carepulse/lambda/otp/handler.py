"""CarePulse OTP AWS Lambda Function.

Handles secure OTP generation, PBKDF2-HMAC-SHA256 hashing, and constant-time
verification with expiration and attempt-limit enforcement. Never logs OTP values.
"""

import hashlib
import hmac
import json
import logging
import os
import re
import secrets
from datetime import datetime, timedelta, timezone

import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
OTP_TTL_SECONDS = int(os.getenv("OTP_TTL_SECONDS", "300"))
MAX_ATTEMPTS = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))
OTP_HASH_PEPPER = os.getenv("OTP_HASH_PEPPER", "")
OTP_TABLE_NAME = os.getenv("OTP_TABLE_NAME", "").strip()


def _parse_event(event: dict) -> dict:
    if isinstance(event, dict) and "body" in event:
        body = event.get("body")
        if isinstance(body, str):
            return json.loads(body) if body.strip() else {}
        if isinstance(body, dict):
            return body
    return event if isinstance(event, dict) else {}


def _hash_otp(email: str, otp: str, salt: str) -> str:
    payload = f"{email}:{otp}:{OTP_HASH_PEPPER}".encode("utf-8")
    digest = hashlib.pbkdf2_hmac("sha256", payload, salt.encode("utf-8"), 100_000)
    return digest.hex()


def _response(status_code: int, body: dict, is_http: bool) -> dict:
    if is_http:
        return {
            "statusCode": status_code,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps(body),
        }
    return {"statusCode": status_code, **body}


def _store_in_dynamodb(email: str, purpose: str, otp_hash: str, salt: str, expires_epoch: int):
    if not OTP_TABLE_NAME:
        return
    table = boto3.resource("dynamodb").Table(OTP_TABLE_NAME)
    table.put_item(
        Item={
            "pk": f"{purpose}#{email}",
            "email": email,
            "purpose": purpose,
            "otp_hash": otp_hash,
            "salt": salt,
            "attempts": 0,
            "expires_at": expires_epoch,
        }
    )


def _verify_in_dynamodb(email: str, purpose: str, otp: str) -> tuple[bool, int, str]:
    table = boto3.resource("dynamodb").Table(OTP_TABLE_NAME)
    key = {"pk": f"{purpose}#{email}"}
    resp = table.get_item(Key=key)
    item = resp.get("Item")
    if not item:
        return False, 404, "No active verification code found."

    now_epoch = int(datetime.now(timezone.utc).timestamp())
    if now_epoch > int(item.get("expires_at", 0)):
        return False, 400, "Verification code has expired."

    attempts = int(item.get("attempts", 0))
    if attempts >= MAX_ATTEMPTS:
        return False, 429, "Maximum verification attempts exceeded."

    expected_hash = item.get("otp_hash", "")
    candidate_hash = _hash_otp(email, otp, item.get("salt", ""))
    if not hmac.compare_digest(expected_hash, candidate_hash):
        table.update_item(
            Key=key,
            UpdateExpression="SET attempts = attempts + :inc",
            ExpressionAttributeValues={":inc": 1},
        )
        remaining = max(0, MAX_ATTEMPTS - (attempts + 1))
        return False, 400, f"Invalid verification code. {remaining} attempt(s) remaining."

    table.delete_item(Key=key)
    return True, 200, "OTP verified successfully."


def lambda_handler(event, context):
    is_http = isinstance(event, dict) and any(
        key in event for key in ("requestContext", "httpMethod", "rawPath", "headers")
    )
    payload = _parse_event(event)

    action = str(payload.get("action", "generate")).strip().lower()
    email = str(payload.get("email", "")).strip().lower()
    purpose = str(payload.get("purpose", "registration")).strip().lower()

    if action == "health":
        return _response(200, {"success": True, "service": "carepulse-otp-lambda"}, is_http)

    if not email or not EMAIL_REGEX.match(email):
        return _response(400, {"success": False, "message": "A valid email address is required."}, is_http)

    if action == "generate":
        otp_code = f"{secrets.randbelow(900000) + 100000}"
        salt = secrets.token_hex(16)
        otp_hash = _hash_otp(email, otp_code, salt)
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=OTP_TTL_SECONDS)
        expires_epoch = int(expires_at.timestamp())

        try:
            _store_in_dynamodb(email, purpose, otp_hash, salt, expires_epoch)
        except ClientError as exc:
            logger.error("DynamoDB error storing OTP metadata for purpose=%s: %s", purpose, exc.response["Error"]["Code"])
            return _response(500, {"success": False, "message": "Failed to store OTP record."}, is_http)

        logger.info("Generated OTP for purpose=%s (storage=%s)", purpose, "dynamodb" if OTP_TABLE_NAME else "stateless")
        body = {
            "success": True,
            "purpose": purpose,
            "expires_in_seconds": OTP_TTL_SECONDS,
            "otp_hash": otp_hash,
            "salt": salt,
            "expires_at": expires_at.isoformat(),
        }
        # Only return raw OTP to trusted internal Lambda callers (never expose on HTTP API Gateway)
        if not is_http:
            body["otp"] = otp_code
        return _response(200, body, is_http)

    if action == "verify":
        otp_input = str(payload.get("otp", "")).strip()
        if not re.fullmatch(r"\d{6}", otp_input):
            return _response(400, {"success": False, "message": "OTP must be a 6-digit numeric code."}, is_http)

        if OTP_TABLE_NAME:
            try:
                ok, code, msg = _verify_in_dynamodb(email, purpose, otp_input)
            except ClientError as exc:
                logger.error("DynamoDB error verifying OTP: %s", exc.response["Error"]["Code"])
                return _response(500, {"success": False, "message": "OTP verification failed."}, is_http)
            return _response(code, {"success": ok, "message": msg}, is_http)

        expected_hash = str(payload.get("otp_hash", "")).strip()
        salt = str(payload.get("salt", "")).strip()
        expires_at_raw = str(payload.get("expires_at", "")).strip()
        if not expected_hash or not salt or not expires_at_raw:
            return _response(400, {"success": False, "message": "Missing OTP verification metadata."}, is_http)

        if datetime.now(timezone.utc) > datetime.fromisoformat(expires_at_raw):
            return _response(400, {"success": False, "message": "Verification code has expired."}, is_http)

        candidate_hash = _hash_otp(email, otp_input, salt)
        if hmac.compare_digest(expected_hash, candidate_hash):
            return _response(200, {"success": True, "message": "OTP verified successfully."}, is_http)
        return _response(400, {"success": False, "message": "Incorrect verification code."}, is_http)

    return _response(400, {"success": False, "message": f"Unsupported action '{action}'."}, is_http)
