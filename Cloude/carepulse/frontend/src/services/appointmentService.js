import api from './api';

export const appointmentService = {
  bookAppointment: (payload) => api.post('/appointments', payload),
  getMyAppointments: () => api.get('/appointments/my'),
  getAppointmentById: (appointmentId) => api.get(`/appointments/${appointmentId}`),
  cancelAppointment: (appointmentId) => api.put(`/appointments/${appointmentId}/cancel`),
  getMyNotifications: () => api.get('/appointments/my-notifications'),
};

export default appointmentService;
