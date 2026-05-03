import { apiRequest } from './apiClient.js';

export const getAdminDashboard = async () => apiRequest('/api/admin/dashboard');

export const getAdminRestaurants = async () => apiRequest('/api/admin/restaurants');
export const createAdminRestaurant = async (payload) =>
  apiRequest('/api/admin/restaurants', { method: 'POST', body: JSON.stringify(payload) });
export const updateAdminRestaurant = async (id, payload) =>
  apiRequest(`/api/admin/restaurants/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
export const disableAdminRestaurant = async (id) =>
  apiRequest(`/api/admin/restaurants/${id}`, { method: 'DELETE' });

export const getAdminMenus = async () => apiRequest('/api/admin/menus');
export const createAdminMenu = async (payload) =>
  apiRequest('/api/admin/menus', { method: 'POST', body: JSON.stringify(payload) });
export const updateAdminMenu = async (id, payload) =>
  apiRequest(`/api/admin/menus/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
export const disableAdminMenu = async (id) =>
  apiRequest(`/api/admin/menus/${id}`, { method: 'DELETE' });

export const getAdminFeedback = async () => apiRequest('/api/admin/feedback');
export const updateAdminFeedbackStatus = async (id, status) =>
  apiRequest(`/api/admin/feedback/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const updateAdminFeedbackNote = async (id, adminNote) =>
  apiRequest(`/api/admin/feedback/${id}/note`, { method: 'PATCH', body: JSON.stringify({ adminNote }) });
