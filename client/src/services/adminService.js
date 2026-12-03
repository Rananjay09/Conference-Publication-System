import apiClient from './apiClient';

export const adminService = {
  getDemoProfiles: async () => {
    const { data } = await apiClient.get('/demo/profiles');
    return data.data;
  },
  updateMyProfile: async (payload) => {
    const { data } = await apiClient.put('/users/profile', payload);
    return data;
  },
  getUsers: async (params = {}) => {
    const { data } = await apiClient.get('/users', { params });
    return data.data;
  },
  updateUserRole: async (id, role) => {
    const { data } = await apiClient.put(`/users/${id}/role`, { role });
    return data;
  },
  updateUserStatus: async (id, isActive) => {
    const { data } = await apiClient.patch(`/users/${id}/status`, { isActive });
    return data;
  },
  getReportsOverview: async (params = {}) => {
    const { data } = await apiClient.get('/reports/overview', { params });
    return data.data;
  },
  exportCsv: async (params = {}) => {
    const response = await apiClient.get('/reports/export', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cps-conference-report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  getAuditLogs: async (params = {}) => {
    const { data } = await apiClient.get('/audit-logs', { params });
    return data.data;
  },
  getNotifications: async () => {
    const { data } = await apiClient.get('/notifications');
    return data;
  },
  markNotificationRead: async (id) => {
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data;
  },
  markAllNotificationsRead: async () => {
    const { data } = await apiClient.patch('/notifications/read-all');
    return data;
  },
};
