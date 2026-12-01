import json
import logging
import os
import uuid
from datetime import datetime
import boto3
from botocore.exceptions import BotoCoreError, ClientError
from flask import current_app

logger = logging.getLogger(__name__)


def _get_boto_client(service_name: str):
    """Create a Boto3 client using explicit keys if set, otherwise IAM role/default chain."""
    region = current_app.config.get("AWS_REGION", os.getenv("AWS_REGION", "ap-south-1"))
    access_key = current_app.config.get("AWS_ACCESS_KEY_ID", "")
    secret_key = current_app.config.get("AWS_SECRET_ACCESS_KEY", "")

    kwargs = {"region_name": region}
    if access_key and secret_key:
        kwargs["aws_access_key_id"] = access_key
        kwargs["aws_secret_access_key"] = secret_key

    return boto3.client(service_name, **kwargs)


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
        logger.error("Failed to invoke OTP Lambda (%s): %s", fn_name, exc)
        return None


def invoke_email_lambda(email_type: str, payload: dict, async_invoke: bool = True) -> dict | None:
    """
    Trigger the CarePulse Email Notification Lambda when USE_LAMBDA_EMAIL is enabled.
    Uses Event (async) invocation by default to avoid blocking user requests.
    """
    if not current_app.config.get("USE_LAMBDA_EMAIL", False):
        return None

    fn_name = current_app.config.get("LAMBDA_EMAIL_FUNCTION_NAME", "carepulse-email-notification")
    idempotency_key = payload.get("idempotency_key") or f"{email_type}-{uuid.uuid4().hex}"
    event_body = {
        "email_type": email_type,
        "idempotency_key": idempotency_key,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        **payload,
    }

    try:
        client = _get_boto_client("lambda")
        invocation_type = "Event" if async_invoke else "RequestResponse"
        response = client.invoke(
            FunctionName=fn_name,
            InvocationType=invocation_type,
            Payload=json.dumps(event_body).encode("utf-8"),
        )
        if async_invoke:
            return {"success": response.get("StatusCode") in (200, 202), "status": "queued_lambda"}
        raw_payload = response["Payload"].read().decode("utf-8")
        return json.loads(raw_payload) if raw_payload else {"success": True, "status": "sent"}
    except (BotoCoreError, ClientError, ValueError) as exc:
        logger.error("Failed to invoke Email Lambda (%s): %s", fn_name, exc)
        return None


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
        "occurred_at": datetime.utcnow().isoformat() + "Z",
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
            logger.error("SQS publish failed for event=%s: %s", event_type, exc)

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
        logger.error("EventBridge publish failed for event=%s: %s", event_type, exc)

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
        logger.error("Event Lambda fallback failed for event=%s: %s", event_type, exc)
        return {"published": False, "mode": "failed"}
