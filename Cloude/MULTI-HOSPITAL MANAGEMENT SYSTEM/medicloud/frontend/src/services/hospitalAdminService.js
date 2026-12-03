import api from './api';

export const hospitalAdminService = {
  getDashboard: () => api.get('/hospital/dashboard').then((r) => r.data),
  getProfile: () => api.get('/hospital/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/hospital/profile', payload).then((r) => r.data),
  listDepartments: () => api.get('/hospital/departments').then((r) => r.data),
  createDepartment: (payload) => api.post('/hospital/departments', payload).then((r) => r.data),
  updateDepartment: (id, payload) => api.put(`/hospital/departments/${id}`, payload).then((r) => r.data),
  listDoctors: (params) => api.get('/hospital/doctors', { params }).then((r) => r.data),
  createDoctor: (payload) => api.post('/hospital/doctors', payload).then((r) => r.data),
  updateDoctor: (id, payload) => api.put(`/hospital/doctors/${id}`, payload).then((r) => r.data),
  deleteDoctor: (id) => api.delete(`/hospital/doctors/${id}`).then((r) => r.data),
  listPatients: (params) => api.get('/hospital/patients', { params }).then((r) => r.data),
  listAppointments: (params) => api.get('/hospital/appointments', { params }).then((r) => r.data),
  updateAppointmentStatus: (id, payload) =>
    api.patch(`/hospital/appointments/${id}/status`, payload).then((r) => r.data),
  getBeds: () => api.get('/hospital/beds').then((r) => r.data),
  addBedCategory: (payload) => api.post('/hospital/beds/categories', payload).then((r) => r.data),
  updateBedCounts: (payload) => api.put('/hospital/beds', payload).then((r) => r.data),
  listEmergencies: (params) => api.get('/hospital/emergencies', { params }).then((r) => r.data),
  updateEmergencyStatus: (id, payload) =>
    api.patch(`/hospital/emergencies/${id}/status`, payload).then((r) => r.data),
};
