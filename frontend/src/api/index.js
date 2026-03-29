import api from './axios';

// Auth
export const authApi = {
  login: (data) => api.post('/api/auth/login', data),
  register: (data) => api.post('/api/auth/register', data),
  me: () => api.get('/api/auth/me'),
};

// Institutions
export const institutionApi = {
  getAll: () => api.get('/api/institutions'),
  getOne: (id) => api.get(`/api/institutions/${id}`),
  create: (data) => api.post('/api/institutions', data),
  update: (id, data) => api.put(`/api/institutions/${id}`, data),
  remove: (id) => api.delete(`/api/institutions/${id}`),
};

// Campuses
export const campusApi = {
  getAll: (institutionId) =>
    api.get('/api/campuses', { params: institutionId ? { institution: institutionId } : {} }),
  getOne: (id) => api.get(`/api/campuses/${id}`),
  create: (data) => api.post('/api/campuses', data),
  update: (id, data) => api.put(`/api/campuses/${id}`, data),
  remove: (id) => api.delete(`/api/campuses/${id}`),
};

// Departments
export const departmentApi = {
  getAll: (campusId) =>
    api.get('/api/departments', { params: campusId ? { campus: campusId } : {} }),
  getOne: (id) => api.get(`/api/departments/${id}`),
  create: (data) => api.post('/api/departments', data),
  update: (id, data) => api.put(`/api/departments/${id}`, data),
  remove: (id) => api.delete(`/api/departments/${id}`),
};

// Programs
export const programApi = {
  getAll: (params) => api.get('/api/programs', { params }),
  getOne: (id) => api.get(`/api/programs/${id}`),
  create: (data) => api.post('/api/programs', data),
  update: (id, data) => api.put(`/api/programs/${id}`, data),
  remove: (id) => api.delete(`/api/programs/${id}`),
};

// Applicants
export const applicantApi = {
  getAll: (params) => api.get('/api/applicants', { params }),
  getOne: (id) => api.get(`/api/applicants/${id}`),
  create: (data) => api.post('/api/applicants', data),
  updateDocs: (id, data) => api.patch(`/api/applicants/${id}/docs`, data),
  updateFee: (id, data) => api.patch(`/api/applicants/${id}/fee`, data),
};

// Allocation
export const allocationApi = {
  check: (data) => api.post('/api/allocation/check', data),
  allocate: (data) => api.post('/api/allocation/allocate', data),
  confirm: (data) => api.post('/api/allocation/confirm', data),
  reject: (data) => api.post('/api/allocation/reject', data),
};

// Dashboard
export const dashboardApi = {
  getSummary: () => api.get('/api/dashboard/summary'),
};
