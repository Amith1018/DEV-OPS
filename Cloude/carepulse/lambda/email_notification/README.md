# CarePulse Email Notification Lambda (`carepulse-email-notification`)

Independently deployable AWS Lambda for synchronous (`otp`) and asynchronous (`appointment_confirmation`, `appointment_status`, `password_reset`) email dispatch strictly via SMTP.

## Features
- Uses **SMTP** (`EMAIL_PROVIDER=smtp`) with STARTTLS (`MAIL_USE_TLS=True`) and credentials loaded from AWS Secrets Manager (`MAIL_SECRET_ARN`).
- Validates recipient email addresses and escapes all user-controlled values in HTML templates.
- Prevents duplicate emails using optional DynamoDB conditional writes (`IDEMPOTENCY_TABLE`), releasing the lock if SMTP delivery fails so retries succeed.
- Never logs OTPs, SMTP passwords, or reset tokens.

## Environment Variables
| Variable | Default | Description |
|---|---|---|
| `EMAIL_PROVIDER` | `smtp` | Must be `smtp` |
| `MAIL_SERVER` | `smtp.gmail.com` | SMTP host |
| `MAIL_PORT` | `587` | SMTP STARTTLS port |
| `MAIL_USE_TLS` | `True` | Enable STARTTLS |
| `MAIL_DEFAULT_SENDER` | `""` | Sender mailbox address |
| `MAIL_SECRET_ARN` | `""` | AWS Secrets Manager ARN containing SMTP JSON config |
| `LOG_LEVEL` | `INFO` | CloudWatch logging level |
| `IDEMPOTENCY_TABLE` | `""` | Optional DynamoDB table (`idempotency_key` string key) |

## Secrets Manager JSON Format
```json
{
  "MAIL_USERNAME": "your-smtp-user@gmail.com",
  "MAIL_PASSWORD": "your-16-char-app-password",
  "MAIL_DEFAULT_SENDER": "your-smtp-user@gmail.com",
  "MAIL_SERVER": "smtp.gmail.com",
  "MAIL_PORT": "587"
}
```

## Package & Deploy
```bash
cd lambda/email_notification
zip -r email-notification-lambda.zip handler.py
aws lambda update-function-code \
  --function-name carepulse-email-notification \
  --zip-file fileb://email-notification-lambda.zip \
  --region ap-south-1
```

## Required IAM Permissions (Least Privilege)
- `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents`
- `secretsmanager:GetSecretValue` scoped to `MAIL_SECRET_ARN`
- If `IDEMPOTENCY_TABLE` is set: `dynamodb:PutItem`, `dynamodb:DeleteItem` scoped to that table ARN
