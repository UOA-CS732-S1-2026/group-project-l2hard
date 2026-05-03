import { apiRequest } from './apiClient.js';

export const getConversations = async () => apiRequest('/api/conversations');

export const getConversationMessages = async (conversationId) =>
  apiRequest(`/api/conversations/${conversationId}/messages`);

export const deleteConversation = async (conversationId) =>
  apiRequest(`/api/conversations/${conversationId}`, { method: 'DELETE' });
