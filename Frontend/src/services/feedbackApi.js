import { apiRequest } from './apiClient.js';

export const submitFeedback = (payload) =>
  apiRequest('/api/feedback', {
    method: 'POST',
    auth: true,
    body: payload,
  });
