import api from './api';

export const emergencyService = {
  getNetworkHospitals: (params) => api.get('/emergency/hospitals', { params }).then((r) => r.data),
  submitRequest: (payload) => api.post('/emergency/requests', payload).then((r) => r.data),
  listRequests: (params) => api.get('/emergency/requests', { params }).then((r) => r.data),
  updateStatus: (id, payload) =>
    api.patch(`/emergency/requests/${id}/status`, payload).then((r) => r.data),
};
