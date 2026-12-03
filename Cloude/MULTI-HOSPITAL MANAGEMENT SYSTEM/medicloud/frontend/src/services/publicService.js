import api from './api';

export const publicService = {
  listHospitals: (params) => api.get('/hospitals', { params }).then((r) => r.data),
  getHospitalDetail: (id) => api.get(`/hospitals/${id}`).then((r) => r.data),
  listDepartments: (params) => api.get('/departments', { params }).then((r) => r.data),
  listDoctors: (params) => api.get('/doctors', { params }).then((r) => r.data),
  getDoctorSlots: (doctorId, date) =>
    api.get(`/doctors/${doctorId}/slots`, { params: { date } }).then((r) => r.data),
  getAnnouncement: () => api.get('/public/announcement').then((r) => r.data),
};
