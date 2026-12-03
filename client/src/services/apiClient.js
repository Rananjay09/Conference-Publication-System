import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Active demo context injected by DemoRoleContext
let activeDemoState = {
  role: 'author',
  userId: '',
};

export const setApiDemoContext = ({ role, userId }) => {
  activeDemoState = {
    role: role || 'author',
    userId: userId || '',
  };
};

apiClient.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers['X-Demo-Role'] = activeDemoState.role || 'author';
  if (activeDemoState.userId) {
    config.headers['X-Demo-User-Id'] = activeDemoState.userId;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Unable to complete the request. Please try again.';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
