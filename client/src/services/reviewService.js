import apiClient from './apiClient';

export const reviewService = {
  getAll: async (params = {}) => {
    const { data } = await apiClient.get('/reviews', { params });
    return data.data;
  },
  getById: async (id) => {
    const { data } = await apiClient.get(`/reviews/${id}`);
    return data.data;
  },
  saveDraft: async (payload, reviewId = null) => {
    if (reviewId) {
      const { data } = await apiClient.put(`/reviews/${reviewId}`, payload);
      return data;
    }
    const { data } = await apiClient.post('/reviews', payload);
    return data;
  },
  submitFinal: async (reviewId, payload) => {
    const { data } = await apiClient.patch(`/reviews/${reviewId}/submit`, payload);
    return data;
  },
  reopen: async (reviewId) => {
    const { data } = await apiClient.patch(`/reviews/${reviewId}/reopen`);
    return data;
  },
  getDecisions: async (params = {}) => {
    const { data } = await apiClient.get('/decisions', { params });
    return data.data;
  },
  makeDecision: async (payload) => {
    const { data } = await apiClient.post('/decisions', payload);
    return data;
  },
  publishDecision: async (submissionId) => {
    const { data } = await apiClient.patch(`/decisions/${submissionId}/publish`);
    return data;
  },
  bulkNotifyDecisions: async (submissionIds = []) => {
    const { data } = await apiClient.post('/decisions/bulk-notify', { submissionIds });
    return data;
  },
  getDiscussions: async (submissionId) => {
    const { data } = await apiClient.get(`/discussions/${submissionId}`);
    return data.data;
  },
  postDiscussion: async (payload) => {
    const { data } = await apiClient.post('/discussions', payload);
    return data;
  },
};
