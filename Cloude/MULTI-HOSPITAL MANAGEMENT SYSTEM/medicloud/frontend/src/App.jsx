import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

// Public & Auth
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { HospitalRegisterPage } from './pages/HospitalRegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { HospitalsDirectoryPage } from './pages/HospitalsDirectoryPage';
import { EmergencyNetworkPage } from './pages/EmergencyNetworkPage';

// Super Admin
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';
import { HospitalsManagement } from './pages/superadmin/HospitalsManagement';
import { HospitalDetailPage } from './pages/superadmin/HospitalDetailPage';
import { HospitalAdminsManagement } from './pages/superadmin/HospitalAdminsManagement';
import { GlobalDoctorsPage } from './pages/superadmin/GlobalDoctorsPage';
import { GlobalPatientsPage } from './pages/superadmin/GlobalPatientsPage';
import { GlobalAppointmentsPage } from './pages/superadmin/GlobalAppointmentsPage';
import { GlobalEmergencyPage } from './pages/superadmin/GlobalEmergencyPage';
import { PlatformSettingsPage } from './pages/superadmin/PlatformSettingsPage';
import { AuditLogsPage } from './pages/superadmin/AuditLogsPage';

// Hospital Admin
import { HospitalAdminDashboard } from './pages/hospitaladmin/HospitalAdminDashboard';
import { HospitalProfilePage } from './pages/hospitaladmin/HospitalProfilePage';
import { HospitalDepartmentsPage } from './pages/hospitaladmin/HospitalDepartmentsPage';
import { HospitalDoctorsPage } from './pages/hospitaladmin/HospitalDoctorsPage';
import { HospitalPatientsPage } from './pages/hospitaladmin/HospitalPatientsPage';
import { HospitalAppointmentsPage } from './pages/hospitaladmin/HospitalAppointmentsPage';
import { HospitalBedsPage } from './pages/hospitaladmin/HospitalBedsPage';
import { HospitalEmergencyPage } from './pages/hospitaladmin/HospitalEmergencyPage';

// Doctor
import { DoctorDashboard } from './pages/doctor/DoctorDashboard';
import { DoctorAppointmentsPage } from './pages/doctor/DoctorAppointmentsPage';
import { DoctorAvailabilityPage } from './pages/doctor/DoctorAvailabilityPage';
import { DoctorPatientsPage } from './pages/doctor/DoctorPatientsPage';
import { DoctorProfilePage } from './pages/doctor/DoctorProfilePage';

// Patient
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { PatientBookAppointmentPage } from './pages/patient/PatientBookAppointmentPage';
import { PatientAppointmentsPage } from './pages/patient/PatientAppointmentsPage';
import { PatientHospitalsPage } from './pages/patient/PatientHospitalsPage';
import { PatientEmergencyRequestPage } from './pages/patient/PatientEmergencyRequestPage';
import { PatientProfilePage } from './pages/patient/PatientProfilePage';

export const App = () => (
  <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/register-hospital" element={<HospitalRegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/hospitals" element={<HospitalsDirectoryPage />} />
    <Route path="/emergency-network" element={<EmergencyNetworkPage />} />

    {/* Super Admin Routes */}
    <Route path="/superadmin/dashboard" element={<ProtectedRoute allowedRoles={['super_admin']}><SuperAdminDashboard /></ProtectedRoute>} />
    <Route path="/superadmin/hospitals" element={<ProtectedRoute allowedRoles={['super_admin']}><HospitalsManagement /></ProtectedRoute>} />
    <Route path="/superadmin/hospitals/:id" element={<ProtectedRoute allowedRoles={['super_admin']}><HospitalDetailPage /></ProtectedRoute>} />
    <Route path="/superadmin/admins" element={<ProtectedRoute allowedRoles={['super_admin']}><HospitalAdminsManagement /></ProtectedRoute>} />
    <Route path="/superadmin/doctors" element={<ProtectedRoute allowedRoles={['super_admin']}><GlobalDoctorsPage /></ProtectedRoute>} />
    <Route path="/superadmin/patients" element={<ProtectedRoute allowedRoles={['super_admin']}><GlobalPatientsPage /></ProtectedRoute>} />
    <Route path="/superadmin/appointments" element={<ProtectedRoute allowedRoles={['super_admin']}><GlobalAppointmentsPage /></ProtectedRoute>} />
    <Route path="/superadmin/emergencies" element={<ProtectedRoute allowedRoles={['super_admin']}><GlobalEmergencyPage /></ProtectedRoute>} />
    <Route path="/superadmin/settings" element={<ProtectedRoute allowedRoles={['super_admin']}><PlatformSettingsPage /></ProtectedRoute>} />
    <Route path="/superadmin/audit-logs" element={<ProtectedRoute allowedRoles={['super_admin']}><AuditLogsPage /></ProtectedRoute>} />

    {/* Hospital Admin Routes */}
    <Route path="/hospital/dashboard" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalAdminDashboard /></ProtectedRoute>} />
    <Route path="/hospital/profile" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalProfilePage /></ProtectedRoute>} />
    <Route path="/hospital/departments" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalDepartmentsPage /></ProtectedRoute>} />
    <Route path="/hospital/doctors" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalDoctorsPage /></ProtectedRoute>} />
    <Route path="/hospital/patients" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalPatientsPage /></ProtectedRoute>} />
    <Route path="/hospital/appointments" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalAppointmentsPage /></ProtectedRoute>} />
    <Route path="/hospital/beds" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalBedsPage /></ProtectedRoute>} />
    <Route path="/hospital/emergencies" element={<ProtectedRoute allowedRoles={['hospital_admin']}><HospitalEmergencyPage /></ProtectedRoute>} />

    {/* Doctor Routes */}
    <Route path="/doctor/dashboard" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
    <Route path="/doctor/appointments" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorAppointmentsPage /></ProtectedRoute>} />
    <Route path="/doctor/availability" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorAvailabilityPage /></ProtectedRoute>} />
    <Route path="/doctor/patients" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorPatientsPage /></ProtectedRoute>} />
    <Route path="/doctor/profile" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorProfilePage /></ProtectedRoute>} />

    {/* Patient Routes */}
    <Route path="/patient/dashboard" element={<ProtectedRoute allowedRoles={['patient']}><PatientDashboard /></ProtectedRoute>} />
    <Route path="/patient/book" element={<ProtectedRoute allowedRoles={['patient']}><PatientBookAppointmentPage /></ProtectedRoute>} />
    <Route path="/patient/appointments" element={<ProtectedRoute allowedRoles={['patient']}><PatientAppointmentsPage /></ProtectedRoute>} />
    <Route path="/patient/hospitals" element={<ProtectedRoute allowedRoles={['patient']}><PatientHospitalsPage /></ProtectedRoute>} />
    <Route path="/patient/emergency" element={<ProtectedRoute allowedRoles={['patient']}><PatientEmergencyRequestPage /></ProtectedRoute>} />
    <Route path="/patient/profile" element={<ProtectedRoute allowedRoles={['patient']}><PatientProfilePage /></ProtectedRoute>} />

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
