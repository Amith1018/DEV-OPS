# CarePulse OTP Lambda (`carepulse-otp`)

Independently deployable AWS Lambda for cryptographically secure 6-digit OTP generation, PBKDF2-HMAC-SHA256 hashing, expiration enforcement, and optional DynamoDB state tracking.

## Features
- Uses `secrets.randbelow` (CSPRNG) and PBKDF2-HMAC-SHA256 with per-OTP salt.
- Never logs raw OTP values or plaintext secrets.
- Supports direct invocation from Flask (`USE_LAMBDA_OTP=true`) or DynamoDB-backed stateful verification (`OTP_TABLE_NAME`).

## Environment Variables
| Variable | Default | Description |
|---|---|---|
| `OTP_TTL_SECONDS` | `300` | Expiration window in seconds (5 minutes) |
| `OTP_MAX_ATTEMPTS` | `5` | Max failed attempts before lock |
| `OTP_HASH_PEPPER` | `""` | Optional server-side HMAC pepper |
| `OTP_TABLE_NAME` | `""` | Optional DynamoDB table (`pk` string partition key) |
| `LOG_LEVEL` | `INFO` | Logging level |

## Package & Deploy
```bash
cd lambda/otp
zip -r otp-lambda.zip handler.py
aws lambda update-function-code \
  --function-name carepulse-otp \
  --zip-file fileb://otp-lambda.zip \
  --region ap-south-1
```

## Required IAM Permissions (Least Privilege)
- `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents`
- If `OTP_TABLE_NAME` is configured: `dynamodb:GetItem`, `dynamodb:PutItem`, `dynamodb:UpdateItem`, `dynamodb:DeleteItem` scoped to that table ARN.
- Flask EC2 Role: `lambda:InvokeFunction` scoped to `carepulse-otp`.
