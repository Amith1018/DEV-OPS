# Smart Hospital Appointment Booking System

Welcome to the **CarePulse Smart Hospital Appointment Booking System** workspace.

The complete project code is organized inside the `hospital-appointment-system/` directory as requested:

- 📁 [`hospital-appointment-system/frontend/`](file:///d:/Ai-english/cloud/Cloude/hospital-appointment-system/frontend): React (Vite) frontend application with modern medical design.
- 📁 [`hospital-appointment-system/backend/`](file:///d:/Ai-english/cloud/Cloude/hospital-appointment-system/backend): Python Flask REST API, MySQL models, JWT auth, and AWS SNS SMS service.
- 📄 [`hospital-appointment-system/README.md`](file:///d:/Ai-english/cloud/Cloude/hospital-appointment-system/README.md): Detailed architectural documentation, MySQL schema, and execution commands.

### Quick Start Commands:

#### 1. Backend (Terminal 1)
```powershell
cd hospital-appointment-system\backend
.\venv\Scripts\python.exe run.py
```
*API running on `http://127.0.0.1:5000`*

#### 2. Frontend (Terminal 2)
```powershell
cd hospital-appointment-system\frontend
npm run dev
```
*Web application running on `http://localhost:3000`*

#### 3. Default Admin Access:
- **Dedicated Admin URL:** `http://localhost:3000/admin/login` (Isolated route; strictly not accessible from public navigation or user login)
- **Admin Email:** `admin@hospital.com`
- **Admin Password:** `Admin@123`

#### 4. Run Automated End-to-End Suite:
```powershell
cd hospital-appointment-system\backend
.\venv\Scripts\python.exe test_system.py
```
*(Executes all 18 verification checks covering Gmail SMTP OTP, Password Reset, Conflict-free Bookings, Admin approvals, and AWS SMS audit logging)*
