import { apiRequest } from './apiClient.js';

export const getProfile = () => apiRequest('/api/profile', { auth: true });

export const updateProfile = (payload) =>
  apiRequest('/api/profile', {
    method: 'PUT',
    auth: true,
    body: payload,
  });
