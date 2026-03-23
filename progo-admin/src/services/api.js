import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE_URL });

// Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => { throw err.response?.data || { error: 'Network error' }; }
);

// Auth
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
};

// Admin
export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getWorkers: (params) => api.get('/admin/workers', { params }),
  approveWorker: (id) => api.put(`/admin/workers/${id}/approve`),
  suspendWorker: (id) => api.put(`/admin/workers/${id}/suspend`),
  getTransactions: (params) => api.get('/admin/transactions', { params }),
  getBookings: (params) => api.get('/admin/bookings', { params }),
  resolveDispute: (id, data) => api.put(`/admin/bookings/${id}/resolve-dispute`, data),
  getUsers: (params) => api.get('/admin/users', { params }),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
};

// Categories
export const categoryService = {
  getAll: () => api.get('/categories'),
};

export default api;
