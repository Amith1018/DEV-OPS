# 🏥 CarePulse - Smart Hospital Appointment Booking System

A modern, full-stack Hospital Appointment Booking platform built with **React (Vite)** frontend, **Python Flask REST API** backend, **MySQL** database, and **AWS Simple Notification Service (SNS)** for automated transactional SMS notifications.

---

## 🌟 Key Features

### 👤 Patient Portal
- **User Registration & Validation**: Complete registration with Full Name, Email, Mobile (E.164 SMS format), Gender, Age, Residential Address, password strength meter, and show/hide password toggles.
- **Email OTP Verification**: 6-digit Gmail SMTP OTP verification during signup (5-minute expiry, 60s resend cooldown, 5-attempt brute-force protection).
- **Secure Authentication**: Public login strictly for patients with email or mobile identifier, JWT authentication, and secure session management.
- **Forgot Password Workflow**: Gmail SMTP password reset links with 15-minute token expiration and secure one-time token redemption.
- **Doctor & Specialty Directory**: Browse verified specialists across Cardiology, Neurology, Orthopedics, Pediatrics, Dermatology, and General Medicine.
- **Smart Appointment Booking**:
  - Filter by medical department.
  - Choose specialist doctor with live consultation fees, qualifications, and schedules.
  - Select appointment date and available time slots.
  - **Zero Double-Booking Guarantee**: Backend conflict prevention prevents multiple bookings for the same doctor and time slot.
  - Instant appointment receipt with unique ID (`APT-YYYYMMDD-XXXX`).
  - Automated **AWS SNS SMS** and **Gmail SMTP Email** booking confirmations.
- **Patient Dashboard**:
  - Manage upcoming consultations with doctor qualifications, fees, and location.
  - View previous appointment history.
  - Cancel appointments with real-time SMS & email confirmation alerts.
  - Update personal profile & contact details.
  - System notification timeline.

### 🛡️ Admin Portal (Dedicated Protected Route)
- **Isolated Admin Route**: Secure access exclusively at `/admin/login` (removed completely from public navigation and normal login page).
- **Dashboard Overview**: Real-time KPI metrics calculated directly from MySQL:
  - Total Registered Patients
  - Total Appointments
  - Today's Appointments
  - Pending Approvals
  - Confirmed Appointments
  - Cancelled Appointments
- **Patient Management**:
  - Searchable directory of all registered patients by name, email, or mobile.
  - Full patient profile modal with complete consultation history drill-down.
- **Appointment Management**:
  - Search and filter appointments by patient name, doctor, code, or status (`pending`, `confirmed`, `completed`, `cancelled`).
  - One-click appointment approval/confirmation triggering instant **AWS SNS Confirmation SMS** & **Gmail SMTP Email**.
  - One-click cancellation triggering instant **AWS SNS Cancellation SMS** & **Gmail SMTP Email**.
- **AWS SNS SMS & Audit Logs**: Real-time delivery logs displaying recipient mobile numbers, message bodies, delivery statuses (`sent`, `simulated`, `failed`), and AWS provider message IDs.

---

## 🏗️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 5, React Router 6, Axios, Lucide React, HTML5, Modern CSS3 |
| **Backend** | Python Flask, Flask-RESTful patterns, Flask Blueprints, Werkzeug Security |
| **Database** | MySQL 8.0, Flask-SQLAlchemy (ORM), PyMySQL, Flask-Migrate |
| **Authentication** | Flask-JWT-Extended (Role-based access control for User & Admin) |
| **Email Service** | Gmail SMTP (`smtplib` + `email`) with HTML & Plain-text templates |
| **Cloud Services** | AWS SNS (Simple Notification Service) via Python Boto3 |
| **Environment** | Python Dotenv for secure secrets isolation |

---

## 📁 Project Structure

```text
hospital-appointment-system/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx           # Responsive navigation (public only, no admin links)
│   │   │   ├── Footer.jsx           # Hospital footer (clean clinical contact info)
│   │   │   └── ProtectedRoute.jsx   # Role guard redirecting admins to /admin/login
│   │   ├── pages/
│   │   │   ├── HomePage.jsx         # Clinical hero, department grid, real doctor profiles
│   │   │   ├── LoginPage.jsx        # Patient login only, show/hide password, forgot link
│   │   │   ├── RegisterPage.jsx     # Registration with password strength & OTP modal
│   │   │   ├── AdminLoginPage.jsx   # Dedicated isolated /admin/login portal
│   │   │   ├── ForgotPasswordPage.jsx # Email reset dispatch via Gmail SMTP
│   │   │   ├── ResetPasswordPage.jsx  # Token-based secure password updater
│   │   │   ├── BookAppointmentPage.jsx # Slot picker, fee summary, instant receipt
│   │   │   ├── UserDashboardPage.jsx   # Patient portal with appointments, profile & alerts
│   │   │   └── AdminDashboardPage.jsx  # Dedicated sidebar layout, real KPI metrics & drill-down
│   │   ├── services/
│   │   │   └── api.js               # Axios instance with JWT interceptors
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Global user session & authentication state
│   │   ├── index.css                # Premium modern medical design system
│   │   ├── App.jsx                  # Main router definitions with layout isolation
│   │   └── main.jsx                 # Vite application entrypoint
│   ├── package.json
│   ├── vite.config.js               # Development proxy to Flask /api
│   └── index.html
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   │   ├── user.py              # User schema & password hashing
│   │   │   ├── doctor.py            # Doctor schema & schedule info
│   │   │   ├── appointment.py       # Appointment schema & conflict detection
│   │   │   ├── sms_log.py           # SMS audit log schema
│   │   │   ├── email_otp.py         # OTP storage with 5-minute expiry & rate limit
│   │   │   └── password_reset.py    # 15-minute token storage for password reset
│   │   ├── routes/
│   │   │   ├── auth_routes.py       # Register, OTP verify, Login, Forgot/Reset endpoints
│   │   │   ├── doctor_routes.py     # Public doctors directory
│   │   │   ├── appointment_routes.py# Booking, patient appointments, cancellation
│   │   │   └── admin_routes.py      # Admin metrics, user list, status & SMS logs
│   │   ├── services/
│   │   │   ├── email_service.py     # smtplib + email Gmail SMTP sender
│   │   │   └── sns_service.py       # Boto3 AWS SNS client & error handling
│   │   └── __init__.py              # Flask app factory, CORS, JWT setup
│   ├── config.py                    # Environment-driven database & AWS configs
│   ├── run.py                       # Server entrypoint with auto-seeding
│   ├── test_system.py               # 18-point automated test suite
│   ├── requirements.txt             # Python dependencies
│   ├── .env.example                 # Sample configuration template
│   └── .env                         # Local runtime configuration
│
├── README.md
└── .gitignore
```

---

## 🗄️ MySQL Database Schema

The system automatically initializes and seeds all required tables upon starting `run.py`:

1. **`users`**:
   - `id`: INT Primary Key (Auto Increment)
   - `full_name`: VARCHAR(150)
   - `email`: VARCHAR(150) UNIQUE
   - `mobile`: VARCHAR(20) UNIQUE
   - `password_hash`: VARCHAR(255)
   - `gender`: VARCHAR(20)
   - `age`: INT
   - `address`: TEXT
   - `role`: VARCHAR(20) (`user` or `admin`)
   - `created_at`: DATETIME

2. **`doctors`**:
   - `id`: INT Primary Key (Auto Increment)
   - `doctor_name`: VARCHAR(150)
   - `specialization`: VARCHAR(100)
   - `qualification`: VARCHAR(100)
   - `experience`: INT (Years)
   - `available_days`: VARCHAR(150)
   - `consultation_fee`: FLOAT
   - `status`: VARCHAR(20)

3. **`appointments`**:
   - `id`: INT Primary Key (Auto Increment)
   - `appointment_code`: VARCHAR(50) UNIQUE (`APT-YYYYMMDD-XXXX`)
   - `user_id`: INT (Foreign Key -> `users.id`)
   - `doctor_id`: INT (Foreign Key -> `doctors.id`)
   - `appointment_date`: DATE
   - `appointment_time`: VARCHAR(20)
   - `reason`: TEXT
   - `status`: VARCHAR(30) (`pending`, `confirmed`, `cancelled`, `completed`)
   - `created_at`: DATETIME

4. **`sms_logs`**:
   - `id`: INT Primary Key (Auto Increment)
   - `user_id`: INT (Foreign Key -> `users.id`)
   - `appointment_id`: INT (Foreign Key -> `appointments.id`)
   - `mobile`: VARCHAR(20)
   - `message`: TEXT
   - `delivery_status`: VARCHAR(30) (`sent`, `simulated`, `failed`)
   - `provider_message_id`: VARCHAR(150)
   - `error_message`: TEXT
   - `created_at`: DATETIME

5. **`email_otps`**:
   - `id`: INT Primary Key (Auto Increment)
   - `email`: VARCHAR(150)
   - `otp_hash`: VARCHAR(255)
   - `purpose`: VARCHAR(50) (`registration`)
   - `temp_data`: JSON (Encrypted temporary registration payload)
   - `attempts`: INT (Max 5 attempts)
   - `expires_at`: DATETIME (5-minute expiration)
   - `created_at`: DATETIME

6. **`password_reset_tokens`**:
   - `id`: INT Primary Key (Auto Increment)
   - `user_id`: INT (Foreign Key -> `users.id`)
   - `token_hash`: VARCHAR(255)
   - `expires_at`: DATETIME (15-minute expiration)
   - `used`: BOOLEAN
   - `created_at`: DATETIME

---

## 🚀 Setup & Execution Guide (Windows PowerShell)

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- MySQL Server 8.0 running locally

---

### Step 1: Database Setup
Make sure MySQL is running and execute:
```powershell
# Open MySQL CLI (adjust port and password as needed)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS hospital_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

---

### Step 2: Backend Setup
1. Open PowerShell and navigate to the backend directory:
```powershell
cd hospital-appointment-system\backend
```

2. Create and activate a Python virtual environment:
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

3. Install required Python packages:
```powershell
pip install -r requirements.txt
```

4. Configure your `.env` file (copy from `.env.example`):
```ini
DB_HOST=localhost
DB_PORT=3307
DB_USER=root
DB_PASSWORD=1234
DB_NAME=hospital_db

SECRET_KEY=hospital-app-secure-secret-key-2026-prod
JWT_SECRET_KEY=hospital-app-jwt-secret-key-2026-prod

# AWS SNS Credentials for SMS (Leave blank to run in simulated mode without throwing errors)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=us-east-1
AWS_SNS_SENDER_ID=HOSPITAL

# Gmail SMTP Configuration
# Set your Gmail address and 16-character App Password
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_16_character_app_password
MAIL_DEFAULT_SENDER=your_email@gmail.com
FRONTEND_URL=http://localhost:3000
```

5. Run the automated verification test suite:
```powershell
python test_system.py
```

6. Start the Flask Backend Server:
```powershell
python run.py
```
> The API will be available at: **http://127.0.0.1:5000**
> The server automatically seeds the default administrator and 6 specialized doctors on first launch.

---

### Step 3: Frontend Setup
1. Open a new PowerShell terminal and navigate to the frontend directory:
```powershell
cd hospital-appointment-system\frontend
```

2. Install dependencies:
```powershell
npm install
```

3. Start the Vite development server:
```powershell
npm run dev
```
> Open your browser at: **http://localhost:3000**

---

## 🔐 Default Credentials

| Role | Email | Password | Access |
|---|---|---|---|
| **Administrator** | `admin@hospital.com` | `Admin@123` | Full Admin Portal (`/admin`) |
| **New Patient** | Register any new account at `/register` | User chosen | Patient Dashboard & Booking |

---

## 📧 Gmail SMTP Email Integration Details

### 1. Generating a Gmail App Password
To send real emails through your Gmail account, Google requires an **App Password** (not your regular personal password):
1. Go to your **Google Account** ([https://myaccount.google.com/](https://myaccount.google.com/)).
2. In the left navigation, select **Security**.
3. Under *"How you sign in to Google"*, make sure **2-Step Verification** is turned **ON**.
4. In the search bar at the top or under 2-Step Verification, search for **"App passwords"**.
5. Enter an app name (e.g. `CarePulse Hospital`) and click **Create**.
6. Google will display a **16-character code** (e.g. `abcd efgh ijkl mnop`).
7. Copy this 16-character code and paste it into `backend/.env` as `MAIL_PASSWORD` (without spaces).
8. Put your Gmail address in `MAIL_USERNAME` and `MAIL_DEFAULT_SENDER`.

```ini
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=your_address@gmail.com
MAIL_PASSWORD=your16charpassword
MAIL_DEFAULT_SENDER=your_address@gmail.com
FRONTEND_URL=http://localhost:3000
```

### 2. Email Features & Triggers
- **Registration OTP Verification**: Sends a 6-digit verification code with a 5-minute expiration time. Users must verify this OTP before their account is activated in MySQL.
- **Appointment Booking Confirmation**: Automatically emails the patient a formatted clinical receipt with Appointment ID, Doctor Name, Specialization, Date, Time, and Consultation Fee upon booking.
- **Appointment Status Updates**: Dispatches an immediate update email whenever the hospital administrator confirms or cancels an appointment, or when the patient requests cancellation.
- **Forgot Password & Reset Link**: Sends a secure password reset link valid for 15 minutes to allow patients to regain access to their accounts safely.
- **Development Simulation Mode**: When `MAIL_USERNAME` or `MAIL_PASSWORD` is blank, emails are automatically logged to the terminal and database simulation mode, allowing local testing without needing active Gmail credentials.

---

## 📡 AWS SNS SMS Integration Details

### How It Works
1. When a patient books an appointment, the backend compiles a formatted SMS:
   ```text
   Hello [Patient Name], your hospital appointment has been booked successfully. 
   Appointment ID: APT-20261130-2625. Doctor: Dr. Rajesh Sharma. 
   Date: 01-Dec-2026. Time: 10:00 AM. Thank you!
   ```
2. The `sns_service.py` formats the phone number to international E.164 standard (e.g., `+919876543210`).
3. If AWS credentials are configured in `.env`, Boto3 sends the SMS using `boto3.client('sns').publish(...)` with `Transactional` message type.
4. If AWS credentials are blank or if the recipient is outside an active sandbox, the service gracefully switches to **Simulated Mode** or logs the exact AWS response, ensuring the appointment is **never lost**.
5. When an administrator **Confirms** or **Cancels** an appointment in the Admin Portal, an update SMS is immediately triggered.
6. Every attempt is logged in the `sms_logs` table and visible directly in the Admin Portal's **AWS SNS Delivery Logs** tab.
