import { apiRequest } from './apiClient.js';

export const getConversations = () => apiRequest('/api/conversations', { auth: true });

export const getConversationMessages = (id) =>
  apiRequest(`/api/conversations/${id}/messages`, { auth: true });

export const deleteConversation = (id) =>
  apiRequest(`/api/conversations/${id}`, {
    method: 'DELETE',
    auth: true,
  });
