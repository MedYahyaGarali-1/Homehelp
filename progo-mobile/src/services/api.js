import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import config from '../config';

const api = axios.create({
  baseURL: config.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - attach auth token
api.interceptors.request.use(
  async (reqConfig) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      reqConfig.headers.Authorization = `Bearer ${token}`;
    }
    return reqConfig;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error.response) {
      // Token expired
      if (error.response.status === 401) {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('user');
        // Navigation to login handled by AuthContext
      }
      throw error.response.data;
    }
    throw { error: 'Network error. Please check your connection.' };
  }
);

// ==================== AUTH ====================
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// ==================== CATEGORIES ====================
export const categoryAPI = {
  getAll: () => api.get('/categories'),
  getBySlug: (slug) => api.get(`/categories/${slug}`),
};

// ==================== CUSTOMER ====================
export const customerAPI = {
  searchWorkers: (params) => api.get('/customers/search-workers', { params }),
  getWorkerProfile: (workerId) => api.get(`/customers/worker/${workerId}`),
  getMyOrders: (params) => api.get('/customers/orders', { params }),
};

// ==================== WORKER ====================
export const workerAPI = {
  getProfile: () => api.get('/workers/profile'),
  updateProfile: (data) => api.put('/workers/profile', data),
  addService: (data) => api.post('/workers/services', data),
  updateService: (index, data) => api.put(`/workers/services/${index}`, data),
  removeService: (index) => api.delete(`/workers/services/${index}`),
  getBookings: (params) => api.get('/workers/bookings', { params }),
  acceptBooking: (id) => api.put(`/workers/bookings/${id}/accept`),
  rejectBooking: (id, reason) => api.put(`/workers/bookings/${id}/reject`, { reason }),
  startJob: (id) => api.put(`/workers/bookings/${id}/start`),
  completeJob: (id) => api.put(`/workers/bookings/${id}/complete`),
  getEarnings: () => api.get('/workers/earnings'),
  withdraw: (amount) => api.post('/workers/withdraw', { amount }),
};

// ==================== BOOKINGS ====================
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  getById: (id) => api.get(`/bookings/${id}`),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { reason }),
  dispute: (id, data) => api.post(`/bookings/${id}/dispute`, data),
};

// ==================== PAYMENTS ====================
export const paymentAPI = {
  createIntent: (bookingId) => api.post('/payments/create-payment-intent', { bookingId }),
  confirm: (data) => api.post('/payments/confirm', data),
  getTransactions: (params) => api.get('/payments/transactions', { params }),
};

// ==================== REVIEWS ====================
export const reviewAPI = {
  create: (data) => api.post('/reviews', data),
  getWorkerReviews: (workerId, params) => api.get(`/reviews/worker/${workerId}`, { params }),
  reply: (reviewId, text) => api.post(`/reviews/${reviewId}/reply`, { text }),
};

// ==================== CHAT ====================
export const chatAPI = {
  getConversations: () => api.get('/chat/conversations'),
  createConversation: (data) => api.post('/chat/conversations', data),
  getMessages: (conversationId, params) =>
    api.get(`/chat/conversations/${conversationId}/messages`, { params }),
  sendMessage: (conversationId, data) =>
    api.post(`/chat/conversations/${conversationId}/messages`, data),
};

// ==================== NOTIFICATIONS ====================
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export default api;
