import api from './api';

export const doctorService = {
  getDashboard: () => api.get('/doctor/dashboard').then((r) => r.data),
  getProfile: () => api.get('/doctor/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/doctor/profile', payload).then((r) => r.data),
  listAppointments: (params) => api.get('/doctor/appointments', { params }).then((r) => r.data),
  updateAppointmentStatus: (id, payload) =>
    api.patch(`/doctor/appointments/${id}/status`, payload).then((r) => r.data),
  getAvailability: () => api.get('/doctor/availability').then((r) => r.data),
  updateAvailability: (payload) => api.put('/doctor/availability', payload).then((r) => r.data),
  listPatients: (params) => api.get('/doctor/patients', { params }).then((r) => r.data),
};
