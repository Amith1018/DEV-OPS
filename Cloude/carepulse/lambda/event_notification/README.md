# CarePulse Event Notification Lambda (`carepulse-event-notification`)

Processes appointment lifecycle events (`appointment.booked`, `appointment.confirmed`, `appointment.cancelled`) asynchronously via **Amazon SQS**, **Amazon EventBridge**, or direct invocation.

## Features
- Supports SQS partial batch failure reporting (`batchItemFailures`) for automatic retries and Dead-Letter Queue (DLQ) routing.
- Supports EventBridge rules (`Source: carepulse.appointments`).
- Optionally emits CloudWatch custom metrics and publishes summary alerts to an admin SNS topic without exposing PII.

## Environment Variables
| Variable | Default | Description |
|---|---|---|
| `ALERT_SNS_TOPIC_ARN` | `""` | Optional SNS topic ARN for admin/ops alerts |
| `EMIT_CLOUDWATCH_METRICS` | `false` | Set `true` to push `AppointmentLifecycleEvent` metrics |
| `CLOUDWATCH_NAMESPACE` | `CarePulse/Appointments` | CloudWatch custom metric namespace |
| `LOG_LEVEL` | `INFO` | Logging level |

## Package & Deploy
```bash
cd lambda/event_notification
zip -r event-notification-lambda.zip handler.py
aws lambda update-function-code \
  --function-name carepulse-event-notification \
  --zip-file fileb://event-notification-lambda.zip \
  --region ap-south-1
```

## Required IAM Permissions (Least Privilege)
- `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents`
- If triggered by SQS: `sqs:ReceiveMessage`, `sqs:DeleteMessage`, `sqs:GetQueueAttributes`
- If `EMIT_CLOUDWATCH_METRICS=true`: `cloudwatch:PutMetricData`
- If `ALERT_SNS_TOPIC_ARN` is set: `sns:Publish` scoped to that topic ARN.
