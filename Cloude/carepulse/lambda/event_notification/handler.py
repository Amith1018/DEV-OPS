"""CarePulse Event Notification AWS Lambda Function.

Processes appointment lifecycle events from EventBridge, Amazon SQS (with
partial batch failure reporting), or direct invocation. Emits structured logs,
optional CloudWatch custom metrics, and optional SNS topic notifications.
"""

import json
import logging
import os
from datetime import datetime, timezone

import boto3
from botocore.exceptions import BotoCoreError, ClientError

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))

SNS_TOPIC_ARN = os.getenv("ALERT_SNS_TOPIC_ARN", "").strip()
CLOUDWATCH_NAMESPACE = os.getenv("CLOUDWATCH_NAMESPACE", "CarePulse/Appointments").strip()
EMIT_METRICS = os.getenv("EMIT_CLOUDWATCH_METRICS", "false").lower() in ("true", "1", "yes")

SUPPORTED_EVENTS = {
    "appointment.booked",
    "appointment.confirmed",
    "appointment.cancelled",
    "appointment.completed",
}


def _extract_event(record: dict) -> dict:
    # SQS event record
    if "body" in record and isinstance(record["body"], str):
        parsed = json.loads(record["body"])
        if "detail" in parsed and isinstance(parsed["detail"], dict):
            return parsed
        return parsed

    # EventBridge event
    if "detail-type" in record:
        detail = record.get("detail", {})
        if isinstance(detail, str):
            detail = json.loads(detail)
        return {
            "event_id": detail.get("event_id") or record.get("id"),
            "event_type": detail.get("event_type") or record.get("detail-type"),
            "occurred_at": detail.get("occurred_at") or record.get("time"),
            "detail": detail.get("detail", detail),
        }

    # Direct invoke
    return record


def _emit_metric(event_type: str):
    if not EMIT_METRICS:
        return
    cw = boto3.client("cloudwatch")
    cw.put_metric_data(
        Namespace=CLOUDWATCH_NAMESPACE,
        MetricData=[
            {
                "MetricName": "AppointmentLifecycleEvent",
                "Dimensions": [{"Name": "EventType", "Value": event_type}],
                "Timestamp": datetime.now(timezone.utc),
                "Value": 1.0,
                "Unit": "Count",
            }
        ],
    )


def _publish_sns_alert(event_type: str, detail: dict):
    if not SNS_TOPIC_ARN:
        return
    sns = boto3.client("sns")
    sns.publish(
        TopicArn=SNS_TOPIC_ARN,
        Subject=f"CarePulse Event: {event_type}",
        Message=json.dumps(
            {
                "event_type": event_type,
                "appointment_code": detail.get("appointment_code"),
                "appointment_id": detail.get("appointment_id"),
                "status": detail.get("status"),
            }
        ),
    )


def _process_single_event(raw_record: dict):
    evt = _extract_event(raw_record)
    event_type = str(evt.get("event_type", "")).strip()
    detail = evt.get("detail") or {}

    if event_type not in SUPPORTED_EVENTS:
        logger.warning("Ignoring unsupported event_type=%s", event_type)
        return {"processed": False, "reason": "unsupported_event_type"}

    logger.info(
        "Processed %s for appointment_code=%s appointment_id=%s",
        event_type,
        detail.get("appointment_code"),
        detail.get("appointment_id"),
    )
    _emit_metric(event_type)
    _publish_sns_alert(event_type, detail)
    return {"processed": True, "event_type": event_type}


def lambda_handler(event, context):
    # Handle SQS batch with partial failure reporting for safe retries
    if isinstance(event, dict) and "Records" in event:
        batch_failures = []
        processed_count = 0

        for record in event["Records"]:
            msg_id = record.get("messageId")
            try:
                _process_single_event(record)
                processed_count += 1
            except (BotoCoreError, ClientError, ValueError, KeyError) as exc:
                logger.error("Failed processing SQS messageId=%s: %s", msg_id, exc)
                if msg_id:
                    batch_failures.append({"itemIdentifier": msg_id})

        return {
            "processed": processed_count,
            "batchItemFailures": batch_failures,
        }

    # Handle EventBridge or direct Lambda invocation
    result = _process_single_event(event if isinstance(event, dict) else {})
    return {"statusCode": 200, **result}
