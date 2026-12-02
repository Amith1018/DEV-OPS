# CarePulse — Smart Hospital Appointment Booking System (AWS DevOps Edition)

CarePulse is a full-stack Hospital Appointment Booking platform built with **React (Vite)**, **Python Flask REST API**, **MySQL / Amazon RDS**, and **AWS Cloud Services** (S3, EC2 + Nginx + Gunicorn, Application Load Balancer, EC2 Auto Scaling, AWS Lambda, SNS, CloudWatch, and GitHub Actions OIDC CI/CD).

---

## 1. Architecture Overview

```mermaid
flowchart LR
    User[Patients & Admins] -->|Static Web| S3["Amazon S3<br/>carepulse-hospital-frontend-2026"]
    User -->|API HTTPS/HTTP| ALB["Application Load Balancer<br/>Health Check: /health"]
    ALB --> ASG["EC2 Auto Scaling Group<br/>Ubuntu + Nginx + Gunicorn"]
    ASG -->|Private Subnet :3306| RDS[("Amazon RDS MySQL 8.0")]
    ASG -->|Boto3 / IAM Role| SNS["AWS SNS (SMS)"]
    ASG -->|Boto3 / IAM Role| L1["Lambda: OTP"]
    ASG -->|Boto3 / IAM Role| L2["Lambda: Email Notification"]
    ASG -->|EventBridge / SQS| L3["Lambda: Event Notification"]
    ASG --> CW["Amazon CloudWatch<br/>Logs & Alarms"]
    GH["GitHub Actions (OIDC)"] -->|Frontend Build| S3
    GH -->|Backend Deploy + /health| ASG
```

---

## 2. Project Structure

```text
carepulse/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── __init__.py
│   │   └── config.py
│   ├── migrations/
│   ├── tests/
│   ├── .env.example
│   ├── gunicorn.conf.py
│   ├── requirements.txt
│   ├── run.py
│   └── test_system.py
│
├── lambda/
│   ├── otp/
│   ├── email_notification/
│   └── event_notification/
│
├── database/
│   └── schema.sql
│
├── deployment/
│   ├── nginx.conf
│   ├── gunicorn.service
│   ├── appspec.yml
│   ├── launch-template-user-data.sh
│   └── scripts/
│       ├── install_dependencies.sh
│       ├── start_server.sh
│       ├── stop_server.sh
│       └── validate_service.sh
│
├── .github/
│   └── workflows/
│       ├── frontend.yml
│       └── backend.yml
│
├── .gitignore
└── README.md
```

> **Note on GitHub Actions:** GitHub only runs workflows located at the **Git repository root** (`.github/workflows/`). If `carepulse/` is inside a parent repository (`DEV-OPS/Cloude/carepulse`), copy `carepulse/.github/workflows/*.yml` to `<repo-root>/.github/workflows/`—both paths (`frontend/**` and `Cloude/carepulse/frontend/**`) are already handled in the workflow files.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 5, React Router 6, Axios, Lucide React |
| Backend | Python 3.12+, Flask 3.0.3, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Gunicorn |
| Database | MySQL 8.0 / Amazon RDS for MySQL (PyMySQL + connection pooling) |
| Serverless | AWS Lambda (`otp`, `email_notification`, `event_notification`), SQS / EventBridge |
| Hosting & Infra | Amazon S3, EC2 (Ubuntu), Nginx, Application Load Balancer, EC2 Auto Scaling, CloudWatch |
| CI/CD & Security | GitHub Actions, AWS IAM OIDC Federation, AWS Secrets Manager, IAM Instance Profiles |

---

## 4. Local Development Setup

### Backend Setup (Windows PowerShell)
```powershell
cd carepulse\backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env with local MySQL host/port/password
.\venv\Scripts\python.exe run.py
```
- Local API: `http://127.0.0.1:5000`
- Health endpoint: `GET http://127.0.0.1:5000/health` and `GET http://127.0.0.1:5000/api/health`

### Frontend Setup (Windows PowerShell)
```powershell
cd carepulse\frontend
npm install
Copy-Item .env.example .env
npm run dev
```
- Local Web App: `http://localhost:3000` (Vite proxies `/api` to `http://127.0.0.1:5000`).

---

## 5. Database Configuration (MySQL / Amazon RDS)

- Schema file: [database/schema.sql](database/schema.sql) (non-destructive `CREATE TABLE IF NOT EXISTS` for all 7 tables: `users`, `doctors`, `appointments`, `sms_logs`, `email_otps`, `password_reset_tokens`, `notifications`).
- Migrations: [backend/migrations/](backend/migrations/) (`flask --app run.py db upgrade`).
- Pooling & Timeouts in [app/config.py](backend/app/config.py): `pool_pre_ping=True`, `pool_recycle=280`, `pool_size=10`, `max_overflow=20`, `connect_timeout=10`, optional `DB_SSL_CA`.
- **RDS Security**: Deploy RDS in private subnets (`PubliclyAccessible = false`) and allow inbound TCP `3306` **only** from the EC2 backend Security Group.

---

## 6. AWS Lambda Integrations

Each function in `lambda/` is independently deployable:
1. **`lambda/otp/`**: Secure CSPRNG 6-digit OTP generation + PBKDF2-HMAC-SHA256 verification (never logs OTPs). Enabled in Flask via `USE_LAMBDA_OTP=true`.
2. **`lambda/email_notification/`**: Dispatches OTP, booking confirmation, status update, and password reset emails via SMTP/Secrets Manager or SES with DynamoDB idempotency deduplication. Enabled via `USE_LAMBDA_EMAIL=true`.
3. **`lambda/event_notification/`**: Consumes `appointment.booked`, `appointment.confirmed`, and `appointment.cancelled` events from SQS (with partial batch failure retry) or EventBridge. Enabled via `USE_LAMBDA_EVENTS=true`.

See each folder's `README.md` for packaging commands and least-privilege IAM permissions.

---

## 7. EC2, Nginx, Gunicorn, ALB & Auto Scaling

### EC2 + Nginx + Gunicorn
- Gunicorn binds internally to `127.0.0.1:8000` via [gunicorn.conf.py](backend/gunicorn.conf.py) and systemd unit [deployment/gunicorn.service](deployment/gunicorn.service).
- Nginx listens on port `80` ([deployment/nginx.conf](deployment/nginx.conf)), proxies `/health` and `/api/` to Gunicorn, and sets security headers.
- Production secrets live in `/etc/carepulse/backend.env` (`chmod 640`, owned by `root:www-data`) or AWS Secrets Manager.

### Application Load Balancer (ALB)
- Target Group: HTTP port `80` targeting EC2 instances, health check path `/health` (expects HTTP `200` with `"status": "healthy"` and RDS check).
- Listeners: `HTTPS:443` with ACM certificate (redirect `HTTP:80 -> HTTPS:443` when certificate is attached).
- EC2 Security Group: Allow inbound port `80` **only** from the ALB Security Group. Do not expose port `8000` or `5000` publicly.

### EC2 Auto Scaling Group (ASG)
- Launch Template uses [deployment/launch-template-user-data.sh](deployment/launch-template-user-data.sh) so every instance pulls secrets from AWS Secrets Manager, installs dependencies, runs `validate_service.sh`, and registers healthy with the ALB target group.
- Recommended capacity: `Min = 2` (across 2 AZs), `Desired = 2`, `Max = 4` with Target Tracking scaling policy on Average CPU Utilization (`60%`).
- **Safe scaling test**: Run a read-only load test (e.g., `ab` or `hey` against `/api/doctors`) or temporarily adjust Desired Capacity `2 -> 3 -> 2` and verify ALB target health and CloudWatch metrics without terminating active DB connections.

---

## 8. Amazon S3 Frontend Hosting & HTTPS

- Existing bucket: `carepulse-hospital-frontend-2026` (`http://carepulse-hospital-frontend-2026.s3-website.ap-south-1.amazonaws.com`).
- Build command: `npm run build` (uses `VITE_API_BASE_URL` at build time).
- **SPA Routing**: Configure S3 Static Website Hosting **Index document** = `index.html` and **Error document** = `index.html` so direct navigation and browser refresh on `/login`, `/book`, `/dashboard`, or `/admin/login` resolve cleanly.
- **S3 Website Limitation & HTTPS**: S3 static website endpoints (`*.s3-website.*`) only support HTTP (`http://`). To serve HTTPS and avoid mixed-content blocks when calling an HTTPS ALB backend, attach **Amazon CloudFront** with an ACM certificate in `us-east-1` and set Custom Error Responses (`403`/`404` -> `/index.html` with HTTP `200`).

---

## 9. GitHub Actions CI/CD & IAM OIDC

### Workflows
- [.github/workflows/frontend.yml](.github/workflows/frontend.yml): Runs on `master` changes in `frontend/**` -> `npm ci`, checks, `npm run build`, OIDC auth, and S3 upload with cache headers.
- [.github/workflows/backend.yml](.github/workflows/backend.yml): Runs on `master` changes in `backend/**` or `deployment/**` -> `pytest -v`, config validation, OIDC auth, CodeDeploy/SSM deploy to EC2/ASG, and `/health` verification.

### Required GitHub Secrets / Variables
| Name | Scope | Purpose |
|---|---|---|
| `AWS_ROLE_ARN` | Secret | IAM Role ARN trusted by `token.actions.githubusercontent.com` (`sub: repo:Amith1018/DEV-OPS:ref:refs/heads/master`) |
| `VITE_API_BASE_URL` | Variable or Secret | Production backend API URL (e.g., `https://api.carepulse.example.com/api`) |
| `BACKEND_HEALTH_URL` | Variable or Secret | ALB `/health` URL for post-deploy verification |
| `CODEDEPLOY_APP_NAME` / `CODEDEPLOY_DEPLOYMENT_GROUP` | Secrets (optional) | Use CodeDeploy instead of SSM tag-based deploy |
| `CLOUDFRONT_DISTRIBUTION_ID` | Secret (optional) | Invalidate CloudFront after S3 upload |

---

## 10. Environment Variable Reference

- Frontend template: [frontend/.env.example](frontend/.env.example)
- Backend template: [backend/.env.example](backend/.env.example)

---

## 11. Testing Commands

```powershell
# Frontend production build
cd carepulse\frontend
npm run build

# Backend unit & API tests (isolated SQLite test DB)
cd carepulse\backend
.\venv\Scripts\python.exe -m unittest discover -s tests -v
# Or with pytest:
# pytest -v
```

---

## 12. Rollback, Troubleshooting & Cost Notes

- **Rollback**: Re-deploy the previous successful Git commit via GitHub Actions `workflow_dispatch` / CodeDeploy deployment history, or restore previous `index.html`/assets from S3 versioning.
- **Troubleshooting**:
  - `502 Bad Gateway` on ALB/Nginx: Check `sudo systemctl status carepulse-gunicorn` and `journalctl -u carepulse-gunicorn -n 100`.
  - `/health` returns `503`: Verify EC2 Security Group is allowed in RDS Security Group on port `3306` and `DB_HOST`/`DB_PASSWORD` in `/etc/carepulse/backend.env`.
  - CORS error in browser: Confirm `CORS_ORIGINS` and `FRONTEND_URL` match the exact scheme + domain (`http://...` vs `https://...`).
- **Cost Controls**: Keep `t3.micro`/`t3.small` EC2 instances, `db.t3.micro`/`db.t4g.micro` RDS, ASG `Max <= 4`, S3 lifecycle expiration for old logs/artifacts, and set AWS Budgets billing alerts.
