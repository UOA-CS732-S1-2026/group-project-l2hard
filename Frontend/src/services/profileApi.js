import { apiRequest } from './apiClient.js';

export const getProfile = async () => apiRequest('/api/profile');

export const updateProfile = async (payload) =>
  apiRequest('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
