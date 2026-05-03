import { apiRequest } from './apiClient.js';

export const getAdminDashboard = () => apiRequest('/api/admin/dashboard', { auth: true });
export const getAdminRestaurants = () => apiRequest('/api/admin/restaurants', { auth: true });
export const createAdminRestaurant = (payload) => apiRequest('/api/admin/restaurants', { method: 'POST', auth: true, body: payload });
export const updateAdminRestaurant = (id, payload) => apiRequest(`/api/admin/restaurants/${id}`, { method: 'PUT', auth: true, body: payload });
export const disableAdminRestaurant = (id) => apiRequest(`/api/admin/restaurants/${id}`, { method: 'DELETE', auth: true });
export const getAdminMenus = () => apiRequest('/api/admin/menus', { auth: true });
export const createAdminMenu = (payload) => apiRequest('/api/admin/menus', { method: 'POST', auth: true, body: payload });
export const updateAdminMenu = (id, payload) => apiRequest(`/api/admin/menus/${id}`, { method: 'PUT', auth: true, body: payload });
export const disableAdminMenu = (id) => apiRequest(`/api/admin/menus/${id}`, { method: 'DELETE', auth: true });
export const getAdminFeedback = () => apiRequest('/api/admin/feedback', { auth: true });
export const updateAdminFeedbackStatus = (id, payload) => apiRequest(`/api/admin/feedback/${id}/status`, { method: 'PATCH', auth: true, body: payload });
