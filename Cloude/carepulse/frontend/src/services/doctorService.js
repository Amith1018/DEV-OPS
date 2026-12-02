import api from './api';

export const doctorService = {
  getDoctors: (specialization = '') =>
    api.get('/doctors', specialization ? { params: { specialization } } : undefined),
  getDoctorById: (doctorId) => api.get(`/doctors/${doctorId}`),
};

export default doctorService;
