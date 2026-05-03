import { apiRequest } from './apiClient.js';

export const submitFeedback = async (payload) =>
  apiRequest('/api/feedback', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
