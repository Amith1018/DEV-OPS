# Highly Available Hospital Website

> **CLOUDNEX 2K26 — Round 2: Build & Deploy**  
> **Project type:** Full-stack web application with AWS cloud deployment  
> **Frontend:** React + Vite | **Backend:** Python Flask | **Database:** MySQL

---

## 1. Project Overview

The Highly Available Hospital Website is a full-stack web application designed to help patients explore hospital services, find doctors, and request appointments. Hospital administrators and doctors can manage appointment workflows through role-based dashboards.

The application is designed to run on AWS with a highly available architecture using an Application Load Balancer, EC2 Auto Scaling, and Amazon RDS for MySQL.

**Project status:** Development and deployment plan. Update this section as features are implemented and tested. Do not describe a feature as deployed until it has been verified.

## 2. Project Objectives

- Build a responsive and professional hospital website.
- Provide patient, doctor, and administrator workflows.
- Implement secure authentication and role-based authorization.
- Store application data in MySQL.
- Deploy the backend on AWS EC2.
- Use Amazon RDS for managed MySQL database hosting.
- Support multiple application instances behind an Application Load Balancer.
- Use EC2 Auto Scaling to respond to changing demand.
- Automate testing and deployment with GitHub Actions.
- Monitor application infrastructure with Amazon CloudWatch.

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React + Vite | User interface |
| Frontend language | JavaScript | Application logic |
| Styling | HTML5 + CSS3 | Responsive interface |
| Routing | React Router | Page navigation |
| API client | Axios | Frontend/backend communication |
| Icons | Lucide React | Interface icons |
| Charts | Recharts | Dashboard analytics |
| Backend | Python 3.11+ | Backend runtime |
| API framework | Flask | REST API |
| ORM | Flask-SQLAlchemy | Database access |
| Database | MySQL | Relational application data |
| Migrations | Flask-Migrate | Database schema migrations |
| Authentication | Flask-JWT-Extended | Token-based authentication |
| Production server | Gunicorn | Runs Flask application |
| Reverse proxy | Nginx | Routes requests to Gunicorn |
| Testing | Pytest | Backend tests |
| Version control | Git + GitHub | Source code management |
| CI/CD | GitHub Actions | Automated testing and deployment |

## 4. Database

**Database: MySQL**

Use MySQL locally during development and Amazon RDS for MySQL in AWS deployment. The application uses Flask-SQLAlchemy to access the database and Flask-Migrate to manage schema changes.

### Planned database tables

| Table | Purpose |
|---|---|
| `users` | Login identity, password hash, and role |
| `patients` | Patient profile information |
| `doctors` | Doctor profile and specialization |
| `departments` | Hospital department information |
| `appointments` | Appointment requests, times, and status |
| `revoked_tokens` | Optional token revocation records |

Use primary keys, foreign keys, unique constraints, indexes, and timestamps where appropriate. Appointment creation must validate doctor availability and prevent overlapping bookings using transaction-safe database logic and suitable constraints.

### Database environment variables

Example only — use your own local or RDS values and never commit real credentials:

```env
DATABASE_URL=mysql+pymysql://DB_USER:DB_PASSWORD@DB_HOST:3306/hospital_db
```

For AWS, keep RDS private and allow database access only from the backend application security group.

## 5. Application Features

### Public website
- Home page
- About hospital
- Departments
- Doctor directory and search
- Contact page
- Appointment booking entry point

### Patient features
- Patient registration and login
- Patient profile
- Browse doctors and departments
- Request appointments
- View appointment status and history
- Cancel eligible appointments

### Doctor features
- Doctor login
- View assigned appointments
- View permitted appointment details
- Manage availability
- Update appointment status where authorized

### Admin features
- Admin login
- Dashboard statistics
- Manage doctors
- Manage departments
- View and manage patients
- Approve or reject appointments
- Search and filter records

All production dashboard statistics and records must come from backend APIs and the database, not hardcoded frontend values.

## 6. Proposed Repository Structure

```text
hospital-cloud/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── routes/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── config.py
│   │   ├── extensions.py
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   └── utils/
│   ├── migrations/
│   ├── tests/
│   ├── requirements.txt
│   ├── run.py
│   ├── .env.example
│   └── gunicorn.conf.py
│
├── .github/
│   └── workflows/
│       └── deploy.yml
│
├── .gitignore
└── README.md
```

## 7. Backend API Plan

Base URL for local development: `http://127.0.0.1:5000/api`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a patient |
| POST | `/auth/login` | Authenticate a user |
| POST | `/auth/refresh` | Refresh an access token |
| POST | `/auth/logout` | Log out / revoke token as configured |
| GET | `/patients/profile` | Get current patient's profile |
| PUT | `/patients/profile` | Update current patient's profile |
| GET | `/patients/appointments` | List current patient's appointments |
| GET | `/doctors` | List and search doctors |
| GET | `/doctors/<id>` | Get doctor details |
| POST | `/doctors` | Create doctor (admin only) |
| PUT | `/doctors/<id>` | Update doctor (admin only) |
| DELETE | `/doctors/<id>` | Deactivate/delete doctor (admin only) |
| GET | `/departments` | List departments |
| POST | `/departments` | Create department (admin only) |
| PUT | `/departments/<id>` | Update department (admin only) |
| DELETE | `/departments/<id>` | Deactivate/delete department (admin only) |
| POST | `/appointments` | Request an appointment |
| GET | `/appointments` | List appointments allowed to current role |
| GET | `/appointments/<id>` | Get an authorized appointment |
| PUT | `/appointments/<id>/status` | Update appointment status if authorized |
| DELETE | `/appointments/<id>` | Cancel an eligible appointment |
| GET | `/admin/dashboard` | Get database-driven dashboard statistics |
| GET | `/admin/appointments` | Admin appointment listing |
| GET | `/admin/patients` | Admin patient listing |
| GET | `/health` | Application health check |

Use consistent JSON response formats, validation errors, HTTP status codes, pagination for lists, and authorization checks on every protected resource. Do not expose patient records to unauthorized users.

## 8. AWS Services

The following services are planned for deployment. Reuse existing resources where they are correctly configured; inspect them before making changes.

| AWS service | Planned use | Priority |
|---|---|---|
| Amazon VPC | Network isolation | Required |
| Public/private subnets | Separate public entry and private workloads | Required |
| Internet Gateway | Internet access for public subnets | Required where needed |
| Amazon EC2 | Run Flask backend instances | Required |
| Application Load Balancer | Distribute requests to healthy backend instances | Required |
| EC2 Auto Scaling | Maintain and scale backend instances | Required for HA demonstration |
| Amazon RDS for MySQL | Managed relational database | Required |
| Amazon S3 | Store uploaded documents/images; optionally frontend build assets | Planned |
| Amazon CloudWatch | Metrics, logs, and alarms | Required |
| AWS IAM | Roles and least-privilege permissions | Required |
| AWS Certificate Manager | TLS certificate for HTTPS on supported endpoints | Recommended |
| Amazon CloudFront | CDN for frontend assets if frontend is hosted on S3 | Optional |
| AWS WAF | Web application firewall | Optional |
| AWS Secrets Manager | Store database and application secrets | Recommended |
| Amazon Route 53 | Domain name and DNS routing | Optional, if a domain is used |

### Proposed deployment layout

- React frontend: build with Vite and host as static assets in S3, optionally delivered through CloudFront.
- Flask backend: run on EC2 using Gunicorn and Nginx.
- Application Load Balancer: route API requests to healthy EC2 targets.
- Auto Scaling Group: manage backend EC2 capacity across two Availability Zones.
- RDS MySQL: remain in private subnets, with access limited to the backend security group.
- S3 uploads: use a private bucket and narrowly scoped EC2 IAM role permissions.

If the existing competition infrastructure uses EC2 to serve both frontend and backend, that approach can be retained if appropriate. Document the actual deployment choice after inspecting the existing resources.

## 9. Security Design

- Hash passwords using a suitable password hashing algorithm.
- Enforce role-based authorization on the backend; frontend route protection alone is not security.
- Validate all request data on the server.
- Restrict CORS to the actual frontend origin.
- Use HTTPS in deployed environments.
- Keep RDS private and restrict MySQL port `3306` to the backend security group.
- Allow backend application traffic only from the load balancer security group.
- Use IAM roles rather than long-lived AWS keys on EC2.
- Keep secrets out of Git and application logs.
- Keep S3 buckets private and use short-lived presigned URLs when needed.
- Protect cookie-based authentication with appropriate Secure, HttpOnly, SameSite, and CSRF controls if cookies are used.
- Apply rate limits to sensitive endpoints such as login and registration.
- Collect and expose only the patient information required for each user role.

This is a competition prototype plan. Handling real patient medical records in production would require additional privacy, regulatory, auditing, retention, and operational review.

## 10. Local Development Setup

### Prerequisites

Install:
- Node.js and npm
- Python 3.11+
- MySQL Server
- Git

### Backend setup (PowerShell)

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create a local MySQL database, for example:

```sql
CREATE DATABASE hospital_db;
```

Create `backend/.env` using the values from `.env.example`. Do not commit `.env`.

Run migrations after the Flask application and migration configuration have been created:

```powershell
flask db upgrade
```

Start the backend using the project's documented development entry point, for example:

```powershell
python run.py
```

The local API should expose:

```text
http://127.0.0.1:5000/api/health
```

### Frontend setup (PowerShell)

```powershell
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:5000/api
```

Start the Vite development server:

```powershell
npm run dev
```

Open the local URL printed by Vite, commonly:

```text
http://localhost:5173
```

The exact commands may need adjustment to match the generated application entry points and scripts.

## 11. CI/CD Plan — GitHub Actions

Planned workflow file:

```text
.github/workflows/deploy.yml
```

Expected pipeline:

1. Trigger on a push to the deployment branch (currently `master`, if that is the repository's branch).
2. Check out the repository.
3. Install backend dependencies.
4. Run backend tests.
5. Install frontend dependencies.
6. Build the React production bundle.
7. Deploy frontend assets to the configured S3 bucket, if S3 hosting is selected.
8. Deploy backend using a consistent strategy for all Auto Scaling instances.
9. Verify application health.
10. Report deployment result.

### Deployment security

- Prefer GitHub Actions OIDC federation with AWS IAM.
- Restrict the deployment role to only required actions and resources.
- Do not place AWS root credentials or long-lived access keys in source code.
- Store runtime secrets in AWS Secrets Manager or a protected server environment.
- Do not update only one EC2 instance if the Auto Scaling Group can launch other instances with older code.
- Use a consistent deployment strategy, such as a tested launch-template update and Instance Refresh or AWS CodeDeploy.
- Define rollback steps and verify health before considering deployment successful.

## 12. Monitoring and Testing

### CloudWatch monitoring
- EC2 CPU utilization and status checks
- ALB request count and target response time
- Healthy and unhealthy target counts
- RDS CPU, storage, connections, and availability
- Application logs and deployment errors
- Alarms for agreed operational thresholds

### Application tests
- Patient registration and login
- Role-based access control
- Doctor and department listing
- Appointment request and validation
- Prevention of overlapping doctor bookings
- Appointment cancellation and status changes
- Unauthorized access attempts
- Database connection and failure handling
- API health endpoint

### Cloud deployment tests
- Frontend availability
- Backend health through the ALB
- RDS connectivity from backend instances
- S3 upload/download permissions
- Target group health checks
- EC2 instance replacement and Auto Scaling behavior
- CI/CD deployment and rollback

Only perform failure simulations on resources that are safe to test. Avoid destructive actions against shared or production resources.

## 13. High Availability Design

The intended high-availability design uses:
- At least two Availability Zones.
- An Application Load Balancer in public subnets across the selected zones.
- Backend EC2 instances in private subnets across the selected zones.
- An Auto Scaling Group with a suitable minimum, desired, and maximum capacity.
- RDS Multi-AZ for database standby and failover support, if configured and supported by the selected RDS deployment.

Expected behavior:
- If an application target becomes unhealthy, the load balancer stops routing new requests to it.
- Auto Scaling can replace unhealthy instances according to its health-check and scaling configuration.
- If an RDS primary fails, Multi-AZ can initiate database failover.
- CloudWatch alarms help operators identify infrastructure issues.

High availability depends on correct configuration, sufficient capacity, application resilience, and testing. Multi-AZ standby is not the same as a read replica and does not replace backups.

## 14. Cost Management

- Reuse existing suitable AWS resources.
- Right-size EC2 and RDS based on actual workload.
- Set AWS Budgets and billing alerts.
- Limit Auto Scaling maximum capacity.
- Review NAT Gateway, load balancer, storage, and data-transfer charges.
- Apply S3 lifecycle rules where suitable.
- Delete only confirmed-unused test resources after approval.
- Stop or remove resources after the competition when no longer needed.

## 15. Implementation Checklist

- [ ] Create React frontend project
- [ ] Build public website pages
- [ ] Build patient dashboard
- [ ] Build doctor dashboard
- [ ] Build admin dashboard
- [ ] Create Flask application structure
- [ ] Implement authentication and authorization
- [ ] Implement doctor and department APIs
- [ ] Implement appointment APIs and booking safeguards
- [ ] Configure MySQL locally
- [ ] Add and test database migrations
- [ ] Connect React to Flask APIs
- [ ] Test complete application locally
- [ ] Inspect existing AWS infrastructure
- [ ] Deploy backend to EC2
- [ ] Connect backend to private RDS
- [ ] Configure ALB health checks
- [ ] Verify Auto Scaling across Availability Zones
- [ ] Configure S3 storage if required
- [ ] Configure CloudWatch monitoring
- [ ] Configure GitHub Actions CI/CD
- [ ] Test deployment and rollback
- [ ] Prepare Round 2 demonstration

## 16. Competition Demonstration Plan

1. Open the hospital website.
2. Register and log in as a patient.
3. Browse departments and doctors.
4. Request an appointment.
5. Show the appointment in the patient dashboard.
6. Log in as an authorized administrator and manage the request.
7. Show the database-backed result.
8. Show the application running behind the AWS Application Load Balancer.
9. Demonstrate a safe EC2 health-check or replacement scenario.
10. Show CloudWatch metrics and a successful CI/CD run.

---

**Prepared for:** CLOUDNEX 2K26 — Round 2: Build & Deploy  
**Project:** Highly Available Hospital Website  
**Frontend:** React  
**Backend:** Python Flask  
**Database:** MySQL / Amazon RDS for MySQL  
**Cloud Platform:** Amazon Web Services (AWS)  
**CI/CD:** GitHub Actions

