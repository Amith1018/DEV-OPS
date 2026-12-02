import api from './api';

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (q = '') => api.get('/admin/users', q ? { params: { q } } : undefined),
  getUserDetails: (userId) => api.get(`/admin/users/${userId}`),
  deleteUser: (userId) => api.delete(`/admin/users/${userId}`),
  deleteAllPatients: () => api.delete('/admin/users'),
  getAppointments: (params = {}) => api.get('/admin/appointments', { params }),
  updateAppointmentStatus: (appointmentId, status) =>
    api.put(`/admin/appointments/${appointmentId}/status`, { status }),
  getNotifications: (params = {}) => api.get('/admin/notifications', { params }),
  getUnreadCount: () => api.get('/admin/notifications/unread-count'),
  markNotificationRead: (id) => api.put(`/admin/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/admin/notifications/read-all'),
  deleteNotification: (id) => api.delete(`/admin/notifications/${id}`),
  getSmsLogs: () => api.get('/admin/sms-logs'),
};

export default adminService;
