# MediCloud — Multi-Hospital Management System

MediCloud is a cloud-native, role-based multi-hospital healthcare management platform built with **React + Vite**, **Python Flask**, **MySQL (Amazon RDS)**, and **AWS Lambda SMTP** (`ap-south-1`).

## Key Capabilities
- **Four Independent Roles with Server-Side RBAC & Hospital Isolation**
  - **Super Admin**: Centralized command center with live DB KPIs, Recharts analytics, hospital onboarding approval/rejection/suspension/archival workflow, hospital admin provisioning, global doctor/patient/appointment/emergency monitoring (excluding sensitive clinical notes), platform settings, and immutable audit logs.
  - **Hospital Admin**: Scoped exclusively to their assigned hospital — hospital profile, departments, doctors, patients, appointment lifecycle, bed category & capacity management (`occupied + reserved <= total`), and emergency coordination.
  - **Doctor**: Dashboard KPIs, appointment approval/completion with authorized clinical notes, weekly working hours & availability status, and assigned patients.
  - **Patient**: OTP-verified registration (6-digit OTP hashed in MySQL `email_otps`, 5-min expiry, 60s resend cooldown, max 5 attempts), multi-hospital appointment booking with conflict prevention, cancellation, password reset (15-min single-use token), and emergency requests.
- **MediCloud Emergency Network**: Live multi-hospital comparison of ICU beds, general ward beds, available doctors, and active emergency cases.
- **AWS Lambda SMTP Email Integration**: Uses `carepulse-email-notification` via Gmail STARTTLS + AWS Secrets Manager (`MAIL_SECRET_ARN`), requiring synchronous delivery acknowledgement before reporting OTP delivery. Never uses Amazon SES.

## Project Structure
```text
medicloud/
├── frontend/                  # React 18 + Vite + Recharts + Lucide Icons
├── backend/                   # Flask 3 + SQLAlchemy + JWT + Alembic Migrations + Pytest
├── lambda/
│   ├── email_notification/    # SMTP STARTTLS + Secrets Manager Lambda
│   ├── otp/                   # OTP generation helper Lambda
│   └── event_notification/    # EventBridge / SNS operational event Lambda
├── database/
│   └── schema.sql             # Non-destructive MySQL 8.0 / Amazon RDS schema
├── deployment/                # Nginx, Gunicorn systemd, CodeDeploy appspec & scripts, IAM policies
└── .github/workflows/         # Frontend S3 & Backend CodeDeploy CI/CD workflows
```

## API Reference (`/api/v1`)
### Authentication (`/api/v1/auth`)
- `POST /register` — Register patient & dispatch 6-digit OTP via `carepulse-email-notification`
- `POST /verify-otp` — Verify OTP & activate patient account
- `POST /resend-otp` — Resend OTP (enforces 60s cooldown)
- `POST /login` — Authenticate & issue JWT access + refresh tokens
- `POST /logout` — Revoke active JWT in `token_blocklist`
- `POST /refresh` — Issue fresh access token
- `POST /forgot-password` — Enumeration-safe password reset email dispatch
- `POST /reset-password` — Single-use token password reset
- `POST /hospital-register` — Public hospital onboarding application (`pending` status)

### Super Admin (`/api/v1/superadmin`)
- `GET /dashboard`, `GET /analytics`
- `GET /hospitals`, `POST /hospitals`, `GET /hospitals/{id}`, `PUT /hospitals/{id}`
- `PATCH /hospitals/{id}/approve`, `/reject`, `/suspend`, `/activate`, `DELETE /hospitals/{id}` (soft archive)
- `GET /admins`, `POST /admins`, `PUT /admins/{id}`, `PATCH /admins/{id}/status`
- `GET /doctors`, `GET /patients`, `GET /appointments`, `GET /emergencies`
- `GET /settings`, `PUT /settings`, `GET /audit-logs`

### Hospital Admin (`/api/v1/hospital`)
- `GET /dashboard`, `GET /profile`, `PUT /profile`
- `GET /departments`, `POST /departments`, `PUT /departments/{id}`
- `GET /doctors`, `POST /doctors`, `PUT /doctors/{id}`
- `GET /patients`, `GET /appointments`, `PATCH /appointments/{id}/status`
- `GET /beds`, `POST /beds/categories`, `PUT /beds`
- `GET /emergencies`, `PATCH /emergencies/{id}/status`

### Doctor (`/api/v1/doctor`)
- `GET /dashboard`, `GET /profile`, `PUT /profile`
- `GET /appointments`, `PATCH /appointments/{id}/status`
- `GET /availability`, `PUT /availability`, `GET /patients`

### Patient (`/api/v1/patient`)
- `GET /dashboard`, `GET /profile`, `PUT /profile`
- `GET /hospitals`, `GET /doctors`
- `POST /appointments`, `GET /appointments`, `PATCH /appointments/{id}/cancel`

### Emergency Network (`/api/v1/emergency`)
- `GET /hospitals` — Live ICU & General bed availability comparison
- `POST /requests`, `GET /requests`, `PATCH /requests/{id}/status`

## Local Development Setup
### Backend
1. Copy `backend/.env.example` to `backend/.env` and set `SECRET_KEY`, `JWT_SECRET_KEY`, and `DATABASE_URL`.
2. Create virtualenv and install requirements:
   ```bash
   cd medicloud/backend
   python -m venv .venv
   pip install -r requirements.txt
   flask --app run.py init-platform
   python run.py
   ```
3. Run tests:
   ```bash
   pytest tests -v
   ```

### Frontend
1. Copy `frontend/.env.example` to `frontend/.env`.
2. Install and run:
   ```bash
   cd medicloud/frontend
   npm install
   npm run dev
   ```

## AWS Deployment (`ap-south-1`)
1. **Secrets Manager**: Create a secret using `deployment/secrets-manager-template.json` with your Gmail App Password and sender address.
2. **Email Lambda (`carepulse-email-notification`)**: Configure `EMAIL_PROVIDER=smtp`, `MAIL_SERVER=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_USE_TLS=True`, `MAIL_DEFAULT_SENDER`, `MAIL_SECRET_ARN`, `LOG_LEVEL=INFO`, and attach `email_lambda_execution_iam_policy` from `deployment/iam-policies.json`.
3. **Database (RDS MySQL)**: Apply `database/schema.sql` or run `flask db upgrade` non-destructively.
4. **Backend (EC2 + ALB + ASG)**: Attach `ec2_backend_iam_policy` from `deployment/iam-policies.json` to the EC2 instance role, configure `/opt/medicloud/backend/.env`, and deploy via CodeDeploy (`deployment/appspec.yml`).
5. **Frontend (S3)**: Set `VITE_API_BASE_URL` to the ALB/API endpoint, run `npm run build`, and sync `dist/` to the S3 static hosting bucket.

## Known Limitations
- In-memory rate limiting (`middleware/rate_limiter.py`) is per-worker process; for multi-instance EC2 Auto Scaling enforcement across nodes, back it with Redis or ALB WAF rules.
- Lambda idempotency deduplication uses warm-container memory in `lambda/email_notification/handler.py` unless backed by an external store such as DynamoDB.
- Live AWS RDS, Secrets Manager, S3, and Gmail SMTP calls require deployed AWS credentials/VPC connectivity and are verified locally using mocked unit/integration tests.
