import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors (401 = unauthorized, remove token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('admin_token');
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// Admin API
export const adminAPI = {
  // Users
  getAllUsers: () => api.get('/admin/users'),
  getUserById: (id) => api.get(`/admin/users/${id}`),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deactivateUser: (id) => api.post(`/admin/users/${id}/deactivate`),

  // Transactions
  getAllTransactions: (params) => api.get('/admin/transactions', { params }),

  // KYC
  getPendingKYC: () => api.get('/kyc/pending'),
  approveKYC: (userId) => api.post(`/kyc/approve/${userId}`),
  rejectKYC: (userId, reason) => api.post(`/kyc/reject/${userId}`, { reason }),

  // Dashboard Stats
  getDashboardStats: () => api.get('/admin/dashboard'),

  // G2 Central Bank Account
  getG2Balance: () => api.get('/g2account/balance'),
  fundG2Account: (data) => api.post('/g2account/fund', data),
  getG2Transactions: (params) => api.get('/g2account/transactions', { params }),
  getG2Summary: () => api.get('/g2account/summary'),
  createG2Account: (data) => api.post('/g2account/create', data),
};

export default api;
