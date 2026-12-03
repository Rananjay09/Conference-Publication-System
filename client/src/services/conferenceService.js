import apiClient from './apiClient';

export const conferenceService = {
  getAll: async (params = {}) => {
    const { data } = await apiClient.get('/conferences', { params });
    return data.data;
  },
  getById: async (id) => {
    const { data } = await apiClient.get(`/conferences/${id}`);
    return data.data;
  },
  create: async (payload) => {
    const { data } = await apiClient.post('/conferences', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await apiClient.put(`/conferences/${id}`, payload);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await apiClient.patch(`/conferences/${id}/status`, { status });
    return data;
  },
};
