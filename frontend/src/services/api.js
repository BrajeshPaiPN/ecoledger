import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecoledger_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle expired or invalid tokens without breaking login errors or React state
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const errMsg = String(error.response?.data?.error || '').toLowerCase();
    const isLoginRequest = requestUrl.includes('/auth/login');
    const isTokenFailure =
      status === 401 ||
      (status === 403 &&
        (errMsg.includes('token') || errMsg.includes('session') || errMsg.includes('expired')));

    if (!isLoginRequest && isTokenFailure) {
      localStorage.removeItem('ecoledger_token');
      localStorage.removeItem('ecoledger_user');
      window.dispatchEvent(
        new CustomEvent('ecoledger:auth-expired', {
          detail: {
            message: error.response?.data?.error || 'Session expired. Please sign in again.',
          },
        })
      );
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getCurrentUser: () => api.get('/auth/me'),
};

export const deviceAPI = {
  list: (params) => api.get('/devices', { params }),
  getById: (id) => api.get(`/devices/${id}`),
  register: (data) => api.post('/devices', data),
  getTypes: () => api.get('/devices/types'),
};

export const departmentAPI = {
  list: () => api.get('/departments'),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

export const userAPI = {
  list: () => api.get('/users'),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

export const inspectionAPI = {
  submit: (data) => api.post('/inspections', data),
  getByDevice: (deviceId) => api.get(`/inspections/device/${deviceId}`),
};

export const recommendationAPI = {
  list: () => api.get('/recommendations'),
  getByDevice: (deviceId) => api.get(`/recommendations/device/${deviceId}`),
  simulate: (data) => api.post('/recommendations/simulate', data),
};

export const repairAPI = {
  list: (params) => api.get('/repairs', { params }),
  getById: (id) => api.get(`/repairs/${id}`),
  create: (data) => api.post('/repairs', data),
  updateStatus: (id, data) => api.put(`/repairs/${id}/status`, data),
};

export const transferAPI = {
  list: (params) => api.get('/transfers', { params }),
  create: (data) => api.post('/transfers', data),
};

export const donationAPI = {
  list: () => api.get('/donations'),
  create: (data) => api.post('/donations', data),
};

export const recyclerAPI = {
  list: () => api.get('/recyclers'),
  create: (data) => api.post('/recyclers', data),
  update: (id, data) => api.put(`/recyclers/${id}`, data),
};

export const disposalAPI = {
  list: () => api.get('/disposals'),
  getById: (id) => api.get(`/disposals/${id}`),
  prepare: (data) => api.post('/disposals/prepare', data),
  createAndAnchor: (data) => api.post('/disposals', data),
};

export const certificateAPI = {
  list: () => api.get('/certificates'),
  publicAudit: (query, hash) =>
    api.get(`/certificates/public/${encodeURIComponent(query)}`, {
      params: hash ? { hash } : {},
    }),
  verify: (data) => api.post('/certificates/verify', data),
  revoke: (deviceId, reason) => api.post(`/certificates/${deviceId}/revoke`, { reason }),
  downloadPdfUrl: (id) => `/api/certificates/${id}/pdf`,
};

export const blockchainAPI = {
  getStatus: () => api.get('/blockchain/status'),
};

export const healthAPI = {
  get: () => api.get('/health'),
};

export const reportAPI = {
  getSummary: () => api.get('/reports/summary'),
  getEsgReport: () => api.get('/reports/esg'),
  getLifecycleReport: (params) => api.get('/reports/lifecycle', { params }),
};

export const dbmsAPI = {
  getOverview: () => api.get('/dbms/overview'),
  runQuery: (sql) => api.post('/dbms/query', { sql }),
};

export default api;
