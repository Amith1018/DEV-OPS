import axios from 'axios';

const normalizeBaseUrl = (rawUrl) => {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '/api';
  }
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const extractErrorMessage = (error, fallback = 'An unexpected error occurred. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle global 401 unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const currentPath = window.location.pathname;
      const publicAuthPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/admin/login', '/'];
      if (!publicAuthPaths.includes(currentPath)) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        const loginTarget = currentPath.startsWith('/admin')
          ? '/admin/login?session_expired=true'
          : '/login?session_expired=true';
        window.location.href = loginTarget;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
