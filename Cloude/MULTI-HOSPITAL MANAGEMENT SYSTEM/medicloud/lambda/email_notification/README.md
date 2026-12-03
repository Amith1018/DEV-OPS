# carepulse-email-notification (MediCloud SMTP Lambda)

Sends transactional healthcare emails (`otp`, `appointment_confirmation`, `appointment_status`, `password_reset`) strictly via Gmail/SMTP STARTTLS using credentials retrieved from AWS Secrets Manager (`MAIL_SECRET_ARN`).

## Required Environment Variables
- `EMAIL_PROVIDER=smtp`
- `MAIL_SERVER=smtp.gmail.com`
- `MAIL_PORT=587`
- `MAIL_USE_TLS=True`
- `MAIL_DEFAULT_SENDER=<SMTP sender mailbox>`
- `MAIL_SECRET_ARN=<Secrets Manager ARN>`
- `LOG_LEVEL=INFO`
