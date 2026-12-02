import json
import logging
import os
import time
import uuid
from datetime import datetime, timezone
from typing import Callable

import boto3
from botocore.config import Config as BotoConfig
from botocore.exceptions import BotoCoreError, ClientError
from flask import current_app

from app.utils.validators import is_valid_email

logger = logging.getLogger(__name__)

_RETRYABLE_AWS_ERRORS = {
    "TooManyRequestsException",
    "ServiceException",
    "EC2ThrottledException",
    "ThrottlingException",
    "RequestLimitExceeded",
    "InternalFailure",
    "ServiceUnavailable",
}


def _get_boto_client(service_name: str):
    """Create a Boto3 client using explicit keys if set, otherwise IAM role/default chain."""
    region = current_app.config.get("AWS_REGION", os.getenv("AWS_REGION", "ap-south-1"))
    access_key = current_app.config.get("AWS_ACCESS_KEY_ID", "")
    secret_key = current_app.config.get("AWS_SECRET_ACCESS_KEY", "")

    kwargs = {
        "region_name": region,
        "config": BotoConfig(
            connect_timeout=5,
            read_timeout=20,
            retries={"max_attempts": 1},
        ),
    }
    if access_key and secret_key:
        kwargs["aws_access_key_id"] = access_key
        kwargs["aws_secret_access_key"] = secret_key

    return boto3.client(service_name, **kwargs)


def _is_retryable_client_error(exc: ClientError) -> bool:
    err = exc.response.get("Error", {}) if hasattr(exc, "response") else {}
    code = err.get("Code", "")
    status_code = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode", 0)
    return code in _RETRYABLE_AWS_ERRORS or status_code >= 500


def invoke_otp_lambda(action: str, payload: dict) -> dict | None:
    """
    Invoke the CarePulse OTP Lambda when USE_LAMBDA_OTP is enabled.
    Returns parsed response dict or None if disabled / fallback needed.
    """
    if not current_app.config.get("USE_LAMBDA_OTP", False):
        return None

    fn_name = current_app.config.get("LAMBDA_OTP_FUNCTION_NAME", "carepulse-otp")
    try:
        client = _get_boto_client("lambda")
        response = client.invoke(
            FunctionName=fn_name,
            InvocationType="RequestResponse",
            Payload=json.dumps({"action": action, **payload}).encode("utf-8"),
        )
        raw_payload = response["Payload"].read().decode("utf-8")
        result = json.loads(raw_payload) if raw_payload else {}
        if response.get("FunctionError"):
            logger.error("OTP Lambda returned FunctionError for action=%s", action)
            return None
        return result
    except (BotoCoreError, ClientError, ValueError) as exc:
        logger.error("Failed to invoke OTP Lambda (%s): %s", fn_name, type(exc).__name__)
        return None


def invoke_email_lambda(email_type: str, payload: dict, async_invoke: bool = True) -> dict | None:
    """
    Trigger the CarePulse Email Notification Lambda when USE_LAMBDA_EMAIL is enabled.
    Returns None ONLY when USE_LAMBDA_EMAIL is disabled.
    When enabled, always returns a structured status dict (never falls back to simulated email).
    Uses bounded retries with a stable idempotency_key on transient AWS errors.
    """
    if not current_app.config.get("USE_LAMBDA_EMAIL", False):
        return None

    to_email = str(payload.get("to_email", "")).strip().lower()
    if not is_valid_email(to_email) or "\r" in to_email or "\n" in to_email:
        logger.warning("Refusing Email Lambda invocation for invalid recipient on email_type=%s", email_type)
        return {"success": False, "status": "failed", "error": "Invalid recipient email address."}

    fn_name = current_app.config.get("LAMBDA_EMAIL_FUNCTION_NAME", "carepulse-email-notification")
    idempotency_key = str(payload.get("idempotency_key") or f"{email_type}-{uuid.uuid4().hex}").strip()
    event_body = {
        **payload,
        "email_type": email_type,
        "to_email": to_email,
        "idempotency_key": idempotency_key,
        "timestamp": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    encoded_payload = json.dumps(event_body).encode("utf-8")
    invocation_type = "Event" if async_invoke else "RequestResponse"

    max_attempts = 3
    for attempt in range(1, max_attempts + 1):
        try:
            client = _get_boto_client("lambda")
            response = client.invoke(
                FunctionName=fn_name,
                InvocationType=invocation_type,
                Payload=encoded_payload,
            )
            status_code = response.get("StatusCode")

            if async_invoke:
                if status_code in (200, 202):
                    logger.info(
                        "Email Lambda async invocation accepted (fn=%s, email_type=%s, status_code=%s, idempotency_key=%s)",
                        fn_name,
                        email_type,
                        status_code,
                        idempotency_key,
                    )
                    return {
                        "success": True,
                        "status": "queued",
                        "accepted": True,
                        "status_code": status_code,
                        "idempotency_key": idempotency_key,
                    }

                logger.error(
                    "Email Lambda async invocation rejected (fn=%s, email_type=%s, status_code=%s, idempotency_key=%s)",
                    fn_name,
                    email_type,
                    status_code,
                    idempotency_key,
                )
                return {
                    "success": False,
                    "status": "failed",
                    "accepted": False,
                    "status_code": status_code,
                    "idempotency_key": idempotency_key,
                    "error": "Email Lambda async invocation was not accepted.",
                }

            raw_payload = response["Payload"].read().decode("utf-8")
            result = json.loads(raw_payload) if raw_payload else {}

            if response.get("FunctionError"):
                error_type = result.get("errorType", "Unhandled") if isinstance(result, dict) else "Unhandled"
                logger.error(
                    "Email Lambda synchronous execution error (fn=%s, email_type=%s, error_type=%s, idempotency_key=%s)",
                    fn_name,
                    email_type,
                    error_type,
                    idempotency_key,
                )
                return {
                    "success": False,
                    "status": "failed",
                    "idempotency_key": idempotency_key,
                    "error": f"Email Lambda execution failed ({error_type}).",
                }

            if isinstance(result, dict) and result.get("success") is True and result.get("status") in ("sent", "deduplicated"):
                return {**result, "idempotency_key": idempotency_key}

            logger.error(
                "Email Lambda synchronous call did not confirm delivery (fn=%s, email_type=%s, status_code=%s, idempotency_key=%s)",
                fn_name,
                email_type,
                status_code,
                idempotency_key,
            )
            return {
                "success": False,
                "status": "failed",
                "idempotency_key": idempotency_key,
                "error": "Email Lambda did not acknowledge delivery.",
            }

        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "ClientError")
            if attempt < max_attempts and _is_retryable_client_error(exc):
                logger.warning(
                    "Transient ClientError (%s) invoking %s for email_type=%s (attempt %s/%s); retrying",
                    err_code,
                    fn_name,
                    email_type,
                    attempt,
                    max_attempts,
                )
                time.sleep(0.2 * attempt)
                continue
            logger.error(
                "Failed to invoke Email Lambda (%s) for email_type=%s idempotency_key=%s code=%s",
                fn_name,
                email_type,
                idempotency_key,
                err_code,
            )
            return {
                "success": False,
                "status": "failed",
                "idempotency_key": idempotency_key,
                "error": f"Email Lambda invocation failed ({err_code}).",
            }
        except (BotoCoreError, ValueError) as exc:
            if attempt < max_attempts and isinstance(exc, BotoCoreError):
                logger.warning(
                    "Transient %s invoking %s for email_type=%s (attempt %s/%s); retrying",
                    type(exc).__name__,
                    fn_name,
                    email_type,
                    attempt,
                    max_attempts,
                )
                time.sleep(0.2 * attempt)
                continue
            logger.error(
                "Failed to invoke Email Lambda (%s) for email_type=%s idempotency_key=%s error=%s",
                fn_name,
                email_type,
                idempotency_key,
                type(exc).__name__,
            )
            return {
                "success": False,
                "status": "failed",
                "idempotency_key": idempotency_key,
                "error": "Email Lambda invocation failed.",
            }

    return {
        "success": False,
        "status": "failed",
        "idempotency_key": idempotency_key,
        "error": "Email Lambda invocation failed after retries.",
    }


def dispatch_email(
    email_type: str,
    payload: dict,
    local_sender: Callable[[], dict] | None = None,
    async_invoke: bool = True,
) -> dict:
    """
    Dispatch an application email through AWS Email Lambda when enabled.
    Never silently falls back to simulated email when USE_LAMBDA_EMAIL is enabled
    or when running in production.
    """
    lambda_res = invoke_email_lambda(email_type, payload, async_invoke=async_invoke)
    if lambda_res is not None:
        return lambda_res

    is_production = current_app.config.get("APP_ENV") == "production" and not current_app.config.get("TESTING", False)
    if is_production:
        logger.error(
            "USE_LAMBDA_EMAIL is disabled in production; refusing simulated email fallback for email_type=%s",
            email_type,
        )
        return {
            "success": False,
            "status": "failed",
            "error": "Email Lambda integration must be enabled in production.",
        }

    if local_sender is not None:
        return local_sender()

    return {"success": False, "status": "failed", "error": "No email sender configured."}


def publish_appointment_event(event_type: str, detail: dict) -> dict:
    """
    Publish appointment lifecycle events to Amazon SQS, EventBridge, or Lambda
    when USE_LAMBDA_EVENTS is enabled. Never blocks or fails the main API transaction.
    """
    if not current_app.config.get("USE_LAMBDA_EVENTS", False):
        return {"published": False, "mode": "disabled"}

    event_payload = {
        "event_id": str(uuid.uuid4()),
        "event_type": event_type,
        "source": "carepulse.backend",
        "occurred_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "detail": detail,
    }

    sqs_url = current_app.config.get("SQS_NOTIFICATION_QUEUE_URL", "")
    if sqs_url:
        try:
            sqs = _get_boto_client("sqs")
            resp = sqs.send_message(
                QueueUrl=sqs_url,
                MessageBody=json.dumps(event_payload),
            )
            return {"published": True, "mode": "sqs", "message_id": resp.get("MessageId")}
        except (BotoCoreError, ClientError) as exc:
            logger.error("SQS publish failed for event=%s: %s", event_type, type(exc).__name__)

    bus_name = current_app.config.get("EVENTBRIDGE_BUS_NAME", "default")
    try:
        eb = _get_boto_client("events")
        resp = eb.put_events(
            Entries=[
                {
                    "Source": "carepulse.appointments",
                    "DetailType": event_type,
                    "Detail": json.dumps(event_payload),
                    "EventBusName": bus_name,
                }
            ]
        )
        failed = resp.get("FailedEntryCount", 0)
        if failed == 0:
            return {"published": True, "mode": "eventbridge"}
        logger.warning("EventBridge rejected %s entry for event=%s", failed, event_type)
    except (BotoCoreError, ClientError) as exc:
        logger.error("EventBridge publish failed for event=%s: %s", event_type, type(exc).__name__)

    fn_name = current_app.config.get("LAMBDA_EVENT_FUNCTION_NAME", "carepulse-event-notification")
    try:
        lam = _get_boto_client("lambda")
        resp = lam.invoke(
            FunctionName=fn_name,
            InvocationType="Event",
            Payload=json.dumps(event_payload).encode("utf-8"),
        )
        return {"published": resp.get("StatusCode") in (200, 202), "mode": "lambda"}
    except (BotoCoreError, ClientError) as exc:
        logger.error("Event Lambda fallback failed for event=%s: %s", event_type, type(exc).__name__)
        return {"published": False, "mode": "failed"}
