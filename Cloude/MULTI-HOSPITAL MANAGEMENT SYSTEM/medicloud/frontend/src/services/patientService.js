import api from './api';

export const patientService = {
  getDashboard: () => api.get('/patient/dashboard').then((r) => r.data),
  getProfile: () => api.get('/patient/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/patient/profile', payload).then((r) => r.data),
  listHospitals: (params) => api.get('/patient/hospitals', { params }).then((r) => r.data),
  listDoctors: (params) => api.get('/patient/doctors', { params }).then((r) => r.data),
  listAppointments: (params) => api.get('/patient/appointments', { params }).then((r) => r.data),
  bookAppointment: (payload) => api.post('/patient/appointments', payload).then((r) => r.data),
  cancelAppointment: (id, reason) =>
    api.patch(`/patient/appointments/${id}/cancel`, { reason }).then((r) => r.data),
};
