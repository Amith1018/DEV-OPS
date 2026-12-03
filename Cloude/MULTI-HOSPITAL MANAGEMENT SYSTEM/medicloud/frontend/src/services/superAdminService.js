import api from './api';

export const superAdminService = {
  getDashboard: () => api.get('/superadmin/dashboard').then((r) => r.data),
  getAnalytics: () => api.get('/superadmin/analytics').then((r) => r.data),
  listHospitals: (params) => api.get('/superadmin/hospitals', { params }).then((r) => r.data),
  createHospital: (payload) => api.post('/superadmin/hospitals', payload).then((r) => r.data),
  getHospitalDetail: (id) => api.get(`/superadmin/hospitals/${id}`).then((r) => r.data),
  updateHospital: (id, payload) => api.put(`/superadmin/hospitals/${id}`, payload).then((r) => r.data),
  approveHospital: (id) => api.patch(`/superadmin/hospitals/${id}/approve`).then((r) => r.data),
  rejectHospital: (id, reason) =>
    api.patch(`/superadmin/hospitals/${id}/reject`, { reason }).then((r) => r.data),
  suspendHospital: (id, reason) =>
    api.patch(`/superadmin/hospitals/${id}/suspend`, { reason }).then((r) => r.data),
  activateHospital: (id) => api.patch(`/superadmin/hospitals/${id}/activate`).then((r) => r.data),
  archiveHospital: (id) =>
    api.delete(`/superadmin/hospitals/${id}`, { data: { confirm_archive: true } }).then((r) => r.data),
  listAdmins: (params) => api.get('/superadmin/admins', { params }).then((r) => r.data),
  createAdmin: (payload) => api.post('/superadmin/admins', payload).then((r) => r.data),
  updateAdmin: (id, payload) => api.put(`/superadmin/admins/${id}`, payload).then((r) => r.data),
  toggleAdminStatus: (id, status) =>
    api.patch(`/superadmin/admins/${id}/status`, { status }).then((r) => r.data),
  listDoctors: (params) => api.get('/superadmin/doctors', { params }).then((r) => r.data),
  updateDoctorStatus: (id, payload) =>
    api.patch(`/superadmin/doctors/${id}/status`, payload).then((r) => r.data),
  listPatients: (params) => api.get('/superadmin/patients', { params }).then((r) => r.data),
  updatePatientStatus: (id, status) =>
    api.patch(`/superadmin/patients/${id}/status`, { status }).then((r) => r.data),
  listAppointments: (params) => api.get('/superadmin/appointments', { params }).then((r) => r.data),
  listEmergencies: (params) => api.get('/superadmin/emergencies', { params }).then((r) => r.data),
  getSettings: () => api.get('/superadmin/settings').then((r) => r.data),
  updateSettings: (settings) => api.put('/superadmin/settings', { settings }).then((r) => r.data),
  listAuditLogs: (params) => api.get('/superadmin/audit-logs', { params }).then((r) => r.data),
};
