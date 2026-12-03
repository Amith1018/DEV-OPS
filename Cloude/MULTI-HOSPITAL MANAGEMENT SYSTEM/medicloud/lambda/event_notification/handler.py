"""MediCloud / carepulse-event-notification AWS Lambda Function.

Handles EventBridge platform operational events (emergency escalations,
hospital approvals, audit summaries) strictly separate from patient email delivery.
"""

import json
import logging
import os
import boto3

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))


def lambda_handler(event, context):
    if isinstance(event, str):
        event = json.loads(event)
    event = event or {}

    detail_type = event.get("detail-type") or event.get("detail_type") or "PlatformEvent"
    detail = event.get("detail") or {}
    logger.info("Processed EventBridge operational event detail_type=%s", detail_type)

    sns_topic_arn = os.getenv("SNS_EMERGENCY_TOPIC_ARN", "").strip()
    if sns_topic_arn and "Emergency" in detail_type:
        sns = boto3.client("sns", region_name=os.getenv("AWS_REGION", "ap-south-1"))
        sns.publish(
            TopicArn=sns_topic_arn,
            Subject=f"MediCloud Operational Alert: {detail_type}",
            Message=json.dumps(detail, default=str),
        )

    return {"statusCode": 200, "body": {"processed": True, "detail_type": detail_type}}
