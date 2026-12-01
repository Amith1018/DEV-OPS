# CarePulse Email Notification Lambda (`carepulse-email-notification`)

Independently deployable AWS Lambda for asynchronous/synchronous email dispatch (`otp`, `appointment_confirmation`, `appointment_status`, `password_reset`).

## Features
- Supports **Gmail SMTP** (via env vars or AWS Secrets Manager `MAIL_SECRET_ARN`) or **Amazon SES** (`EMAIL_PROVIDER=ses`).
- Prevents duplicate emails using optional DynamoDB conditional writes (`IDEMPOTENCY_TABLE`).
- Never logs OTPs, SMTP passwords, or reset tokens.

## Environment Variables
| Variable | Default | Description |
|---|---|---|
| `EMAIL_PROVIDER` | `smtp` | `smtp` or `ses` |
| `MAIL_SECRET_ARN` | `""` | Optional Secrets Manager ARN containing SMTP JSON config |
| `MAIL_SERVER` | `smtp.gmail.com` | SMTP host |
| `MAIL_PORT` | `587` | SMTP TLS port |
| `MAIL_DEFAULT_SENDER` | `""` | Verified sender address |
| `IDEMPOTENCY_TABLE` | `""` | Optional DynamoDB table (`idempotency_key` string key) |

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
- If `MAIL_SECRET_ARN` is set: `secretsmanager:GetSecretValue` scoped to that secret ARN.
- If `EMAIL_PROVIDER=ses`: `ses:SendEmail`, `ses:SendRawEmail` scoped to verified sender identity.
- If `IDEMPOTENCY_TABLE` is set: `dynamodb:PutItem` scoped to that table ARN.
