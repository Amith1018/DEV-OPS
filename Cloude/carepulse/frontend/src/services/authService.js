import api from './api';

export const authService = {
  login: (identifier, password) => api.post('/auth/login', { identifier, password }),
  register: (formData) => api.post('/auth/register', formData),
  verifyEmail: (email, otp) => api.post('/auth/verify-email', { email, otp }),
  resendOtp: (email) => api.post('/auth/resend-otp', { email }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (updateData) => api.put('/auth/profile', updateData),
};

export default authService;
