import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hyundai_ai_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('hyundai_ai_token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (err.response?.data?.message) {
    return err.response.data.message;
  }
  if (err.response?.data?.detail) {
    return err.response.data.detail;
  }
  if (err.message) {
    return err.message;
  }
  return fallback;
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const healthApi = {
  check: () => api.get('/health').then((r) => r.data),
};

export const documentsApi = {
  list: () => api.get('/documents').then((r) => r.data),
  get: (id) => api.get(`/documents/${id}`).then((r) => r.data),
  upload: (formData) =>
    api
      .post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  remove: (id) => api.delete(`/documents/${id}`).then((r) => r.data),
};

export const chatApi = {
  sendMessage: (payload) => api.post('/chat', payload).then((r) => r.data),
  listConversations: () => api.get('/chat/conversations').then((r) => r.data),
  getConversation: (id) => api.get(`/chat/conversations/${id}`).then((r) => r.data),
  deleteConversation: (id) => api.delete(`/chat/conversations/${id}`).then((r) => r.data),
};

export const vehiclesApi = {
  compare: (payload) => api.post('/vehicles/compare', payload).then((r) => r.data),
  recommend: (payload) => api.post('/vehicles/recommend', payload).then((r) => r.data),
};

export default api;
