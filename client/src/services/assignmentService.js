import apiClient from './apiClient';

export const assignmentService = {
  getAll: async (params = {}) => {
    const { data } = await apiClient.get('/assignments', { params });
    return data.data;
  },
  getRecommendations: async (submissionId) => {
    const { data } = await apiClient.get(`/assignments/recommendations/${submissionId}`);
    return data.data;
  },
  assign: async (payload) => {
    const { data } = await apiClient.post('/assignments', payload);
    return data;
  },
  reassign: async (id, payload) => {
    const { data } = await apiClient.put(`/assignments/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await apiClient.delete(`/assignments/${id}`);
    return data;
  },
  respond: async (id, response, declineReason = '') => {
    const { data } = await apiClient.post(`/assignments/${id}/respond`, {
      response,
      declineReason,
    });
    return data;
  },
  getConflicts: async (params = {}) => {
    const { data } = await apiClient.get('/conflicts', { params });
    return data.data;
  },
  declareConflict: async (payload) => {
    const { data } = await apiClient.post('/conflicts', payload);
    return data;
  },
  resolveConflict: async (id) => {
    const { data } = await apiClient.patch(`/conflicts/${id}/resolve`);
    return data;
  },
};
