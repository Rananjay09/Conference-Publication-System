import apiClient from './apiClient';

export const submissionService = {
  getAll: async (params = {}) => {
    const { data } = await apiClient.get('/submissions', { params });
    return data.data;
  },
  getById: async (id) => {
    const { data } = await apiClient.get(`/submissions/${id}`);
    return data.data;
  },
  create: async (formData, onUploadProgress) => {
    const { data } = await apiClient.post('/submissions', formData, {
      onUploadProgress,
    });
    return data;
  },
  update: async (id, payload) => {
    const { data } = await apiClient.put(`/submissions/${id}`, payload);
    return data;
  },
  uploadManuscript: async (id, file, notes, onUploadProgress) => {
    const formData = new FormData();
    formData.append('manuscript', file);
    if (notes) formData.append('notes', notes);
    const { data } = await apiClient.post(`/submissions/${id}/upload`, formData, {
      onUploadProgress,
    });
    return data;
  },
  withdraw: async (id) => {
    const { data } = await apiClient.patch(`/submissions/${id}/withdraw`);
    return data;
  },
  getRebuttals: async (submissionId) => {
    const { data } = await apiClient.get(`/rebuttals/${submissionId}`);
    return data.data;
  },
  submitRebuttal: async (payload) => {
    const { data } = await apiClient.post('/rebuttals', payload);
    return data;
  },
};
