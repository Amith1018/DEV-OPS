import json
import boto3
from botocore.exceptions import BotoCoreError, ClientError
from flask import current_app


def _get_boto_client(service_name: str):
    region = current_app.config.get("AWS_REGION", "ap-south-1")
    access_key = current_app.config.get("AWS_ACCESS_KEY_ID") or None
    secret_key = current_app.config.get("AWS_SECRET_ACCESS_KEY") or None
    kwargs = {"region_name": region}
    if access_key and secret_key:
        kwargs["aws_access_key_id"] = access_key
        kwargs["aws_secret_access_key"] = secret_key
    return boto3.client(service_name, **kwargs)


def invoke_email_lambda(payload: dict) -> tuple[bool, str, dict | None]:
    """Synchronously invoke carepulse-email-notification and verify delivery acknowledgement.

    A 202 async invocation is NOT treated as proof of email delivery; we invoke
    with RequestResponse and require statusCode == 200 and body.delivered == True.
    """
    fn_name = current_app.config.get("LAMBDA_EMAIL_FUNCTION_NAME", "carepulse-email-notification")
    try:
        client = _get_boto_client("lambda")
        response = client.invoke(
            FunctionName=fn_name,
            InvocationType="RequestResponse",
            Payload=json.dumps(payload).encode("utf-8"),
        )
        http_status = response.get("StatusCode")
        if http_status != 200 or response.get("FunctionError"):
            current_app.logger.error(
                "Email Lambda failed: status=%s function_error=%s",
                http_status,
                response.get("FunctionError"),
            )
            return False, "Email delivery service returned an execution error.", None

        raw_body = response["Payload"].read().decode("utf-8") if response.get("Payload") else "{}"
        parsed = json.loads(raw_body) if raw_body else {}
        body = parsed.get("body", parsed)
        if isinstance(body, str):
            body = json.loads(body)

        lambda_status = parsed.get("statusCode", 200)
        delivered = bool(body.get("delivered") or body.get("sent"))
        if lambda_status == 200 and delivered:
            return True, body.get("message", "Email delivered via Lambda SMTP."), body

        return (
            False,
            body.get("message") or "Email Lambda did not confirm delivery.",
            body,
        )
    except (BotoCoreError, ClientError, ValueError, KeyError) as exc:
        current_app.logger.error("Email Lambda invocation exception: %s", type(exc).__name__)
        return False, "Unable to reach email delivery service.", None


def invoke_otp_lambda(payload: dict) -> tuple[bool, dict | None]:
    fn_name = current_app.config.get("LAMBDA_OTP_FUNCTION_NAME", "carepulse-otp")
    try:
        client = _get_boto_client("lambda")
        response = client.invoke(
            FunctionName=fn_name,
            InvocationType="RequestResponse",
            Payload=json.dumps(payload).encode("utf-8"),
        )
        if response.get("StatusCode") != 200 or response.get("FunctionError"):
            return False, None
        raw_body = response["Payload"].read().decode("utf-8") if response.get("Payload") else "{}"
        return True, json.loads(raw_body)
    except (BotoCoreError, ClientError, ValueError) as exc:
        current_app.logger.error("OTP Lambda invocation failed: %s", type(exc).__name__)
        return False, None


def publish_platform_event(detail_type: str, detail: dict) -> bool:
    """Publish operational platform events to EventBridge (kept separate from patient email delivery)."""
    if not current_app.config.get("USE_LAMBDA_EVENTS", False):
        return False
    bus_name = current_app.config.get("EVENTBRIDGE_BUS_NAME", "default")
    try:
        client = _get_boto_client("events")
        resp = client.put_events(
            Entries=[
                {
                    "Source": "medicloud.platform",
                    "DetailType": detail_type,
                    "Detail": json.dumps(detail, default=str),
                    "EventBusName": bus_name,
                }
            ]
        )
        return resp.get("FailedEntryCount", 1) == 0
    except (BotoCoreError, ClientError) as exc:
        current_app.logger.warning("EventBridge publish failed: %s", type(exc).__name__)
        return False
