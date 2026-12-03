-- MediCloud Multi-Hospital Management System
-- Non-destructive MySQL 8.0 / Amazon RDS schema matching SQLAlchemy models

CREATE DATABASE IF NOT EXISTS hospital_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hospital_db;

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'patient',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  is_verified TINYINT(1) NOT NULL DEFAULT 1,
  welcome_email_sent TINYINT(1) NOT NULL DEFAULT 0,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_mobile (mobile),
  KEY ix_users_role (role),
  KEY ix_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hospitals (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  code VARCHAR(40) NOT NULL,
  registration_number VARCHAR(80) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NULL,
  country VARCHAR(80) NOT NULL DEFAULT 'India',
  website VARCHAR(255) NULL,
  logo_url VARCHAR(500) NULL,
  documents_json TEXT NULL,
  description TEXT NULL,
  emergency_capable TINYINT(1) NOT NULL DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  rejection_reason TEXT NULL,
  suspension_reason TEXT NULL,
  approved_by INT NULL,
  approved_at DATETIME NULL,
  archived_at DATETIME NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hospitals_code (code),
  UNIQUE KEY uq_hospitals_registration_number (registration_number),
  KEY ix_hospitals_name (name),
  KEY ix_hospitals_city (city),
  KEY ix_hospitals_state (state),
  KEY ix_hospitals_status (status),
  KEY ix_hospitals_is_deleted (is_deleted),
  CONSTRAINT fk_hospitals_approved_by FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hospital_admins (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  hospital_id INT NOT NULL,
  designation VARCHAR(100) NOT NULL DEFAULT 'Hospital Administrator',
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  assigned_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hospital_admins_user_id (user_id),
  KEY ix_hospital_admins_hospital_id (hospital_id),
  KEY ix_hospital_admins_status (status),
  CONSTRAINT fk_hospital_admins_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_hospital_admins_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_hospital_admins_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS departments (
  id INT NOT NULL AUTO_INCREMENT,
  hospital_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(30) NULL,
  description TEXT NULL,
  floor_or_wing VARCHAR(80) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_department_hospital_name (hospital_id, name),
  KEY ix_departments_hospital_id (hospital_id),
  KEY ix_departments_status (status),
  CONSTRAINT fk_departments_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctors (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  hospital_id INT NOT NULL,
  department_id INT NULL,
  doctor_name VARCHAR(150) NOT NULL,
  specialization VARCHAR(120) NOT NULL,
  qualification VARCHAR(150) NOT NULL,
  license_number VARCHAR(80) NULL,
  experience_years INT NOT NULL DEFAULT 0,
  consultation_fee FLOAT NOT NULL DEFAULT 500.0,
  available_days VARCHAR(150) NOT NULL DEFAULT 'Mon, Tue, Wed, Thu, Fri',
  bio TEXT NULL,
  verification_status VARCHAR(20) NOT NULL DEFAULT 'verified',
  availability_status VARCHAR(20) NOT NULL DEFAULT 'available',
  complaints_count INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doctors_user_id (user_id),
  UNIQUE KEY uq_doctors_license_number (license_number),
  KEY ix_doctors_hospital_id (hospital_id),
  KEY ix_doctors_department_id (department_id),
  KEY ix_doctors_specialization (specialization),
  KEY ix_doctors_status (status),
  CONSTRAINT fk_doctors_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_doctors_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_doctors_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctor_availabilities (
  id INT NOT NULL AUTO_INCREMENT,
  doctor_id INT NOT NULL,
  hospital_id INT NOT NULL,
  day_of_week VARCHAR(10) NOT NULL,
  start_time VARCHAR(10) NOT NULL,
  end_time VARCHAR(10) NOT NULL,
  slot_duration_minutes INT NOT NULL DEFAULT 30,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doctor_day_start (doctor_id, day_of_week, start_time),
  KEY ix_doctor_avail_hospital (hospital_id),
  CONSTRAINT fk_doctor_avail_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_doctor_avail_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointment_slots (
  id INT NOT NULL AUTO_INCREMENT,
  doctor_id INT NOT NULL,
  hospital_id INT NOT NULL,
  slot_date DATE NOT NULL,
  start_time VARCHAR(20) NOT NULL,
  end_time VARCHAR(20) NOT NULL,
  is_booked TINYINT(1) NOT NULL DEFAULT 0,
  is_blocked TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doctor_slot_datetime (doctor_id, slot_date, start_time),
  KEY ix_slots_hospital_date (hospital_id, slot_date),
  CONSTRAINT fk_slots_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_slots_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS patients (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  primary_hospital_id INT NULL,
  date_of_birth DATE NULL,
  age INT NULL,
  gender VARCHAR(20) NULL,
  blood_group VARCHAR(10) NULL,
  emergency_contact_name VARCHAR(150) NULL,
  emergency_contact_phone VARCHAR(30) NULL,
  address TEXT NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  medical_notes_summary TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_patients_user_id (user_id),
  KEY ix_patients_primary_hospital (primary_hospital_id),
  KEY ix_patients_status (status),
  CONSTRAINT fk_patients_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_patients_hospital FOREIGN KEY (primary_hospital_id) REFERENCES hospitals (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointments (
  id INT NOT NULL AUTO_INCREMENT,
  appointment_code VARCHAR(50) NOT NULL,
  hospital_id INT NOT NULL,
  department_id INT NULL,
  doctor_id INT NOT NULL,
  patient_id INT NOT NULL,
  slot_id INT NULL,
  appointment_date DATE NOT NULL,
  appointment_time VARCHAR(20) NOT NULL,
  reason TEXT NULL,
  clinical_notes TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  status_reason TEXT NULL,
  cancelled_by_role VARCHAR(30) NULL,
  confirmation_email_sent TINYINT(1) NOT NULL DEFAULT 0,
  last_notified_status VARCHAR(30) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_appointments_code (appointment_code),
  KEY ix_appointments_doctor_date_time (doctor_id, appointment_date, appointment_time),
  KEY ix_appointments_hospital_status (hospital_id, status),
  KEY ix_appointments_patient_id (patient_id),
  CONSTRAINT fk_appointments_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_appointments_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT,
  CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
  CONSTRAINT fk_appointments_slot FOREIGN KEY (slot_id) REFERENCES appointment_slots (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bed_categories (
  id INT NOT NULL AUTO_INCREMENT,
  hospital_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(40) NOT NULL,
  description TEXT NULL,
  is_icu TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bed_category_hospital_code (hospital_id, code),
  KEY ix_bed_categories_hospital (hospital_id),
  CONSTRAINT fk_bed_categories_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bed_availabilities (
  id INT NOT NULL AUTO_INCREMENT,
  hospital_id INT NOT NULL,
  category_id INT NOT NULL,
  total_beds INT NOT NULL DEFAULT 0,
  occupied_beds INT NOT NULL DEFAULT 0,
  reserved_beds INT NOT NULL DEFAULT 0,
  available_beds INT NOT NULL DEFAULT 0,
  updated_by INT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bed_availability_category (category_id),
  KEY ix_bed_avail_hospital (hospital_id),
  CONSTRAINT fk_bed_avail_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_bed_avail_category FOREIGN KEY (category_id) REFERENCES bed_categories (id) ON DELETE CASCADE,
  CONSTRAINT fk_bed_avail_updated_by FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS emergency_requests (
  id INT NOT NULL AUTO_INCREMENT,
  request_code VARCHAR(50) NOT NULL,
  hospital_id INT NOT NULL,
  patient_id INT NULL,
  requester_user_id INT NULL,
  requester_name VARCHAR(150) NOT NULL,
  requester_phone VARCHAR(30) NOT NULL,
  patient_name VARCHAR(150) NOT NULL,
  patient_age INT NULL,
  priority_level VARCHAR(20) NOT NULL DEFAULT 'high',
  required_bed_type VARCHAR(40) NOT NULL DEFAULT 'ICU',
  symptoms_summary TEXT NULL,
  location_address TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  assigned_doctor_id INT NULL,
  response_notes TEXT NULL,
  acknowledged_at DATETIME NULL,
  resolved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_emergency_request_code (request_code),
  KEY ix_emergency_hospital_status (hospital_id, status),
  KEY ix_emergency_priority (priority_level),
  CONSTRAINT fk_emergency_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_emergency_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE SET NULL,
  CONSTRAINT fk_emergency_requester FOREIGN KEY (requester_user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_emergency_doctor FOREIGN KEY (assigned_doctor_id) REFERENCES doctors (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_otps (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(150) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  purpose VARCHAR(50) NOT NULL DEFAULT 'registration',
  payload_data TEXT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  resend_available_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_email_otps_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_password_reset_tokens_user_id (user_id),
  KEY ix_password_reset_tokens_hash (token_hash),
  CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  notification_type VARCHAR(50) NOT NULL DEFAULT 'general',
  recipient_role VARCHAR(30) NOT NULL DEFAULT 'patient',
  user_id INT NULL,
  hospital_id INT NULL,
  related_appointment_id INT NULL,
  related_emergency_id INT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_notifications_recipient_read (recipient_role, is_read),
  KEY ix_notifications_user_id (user_id),
  KEY ix_notifications_hospital_id (hospital_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_appointment FOREIGN KEY (related_appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_emergency FOREIGN KEY (related_emergency_id) REFERENCES emergency_requests (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT NOT NULL AUTO_INCREMENT,
  actor_user_id INT NULL,
  actor_email VARCHAR(150) NULL,
  actor_role VARCHAR(30) NOT NULL DEFAULT 'system',
  action VARCHAR(120) NOT NULL,
  target_type VARCHAR(60) NOT NULL,
  target_id VARCHAR(80) NULL,
  hospital_id INT NULL,
  ip_address VARCHAR(64) NULL,
  metadata_json TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_audit_logs_actor_user_id (actor_user_id),
  KEY ix_audit_logs_action (action),
  KEY ix_audit_logs_hospital_id (hospital_id),
  KEY ix_audit_logs_created_at (created_at),
  CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_logs_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS platform_settings (
  id INT NOT NULL AUTO_INCREMENT,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'system',
  description TEXT NULL,
  updated_by INT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_platform_settings_key (setting_key),
  KEY ix_platform_settings_category (category),
  CONSTRAINT fk_platform_settings_updated_by FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS token_blocklist (
  id INT NOT NULL AUTO_INCREMENT,
  jti VARCHAR(64) NOT NULL,
  token_type VARCHAR(20) NOT NULL DEFAULT 'access',
  user_id INT NULL,
  revoked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_token_blocklist_jti (jti),
  CONSTRAINT fk_token_blocklist_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
