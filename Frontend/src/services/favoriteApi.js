import { apiRequest } from './apiClient.js';

export const getFavorites = async () => apiRequest('/api/favorites');

export const addFavoriteByMenuId = async ({ menuId, menuName, restaurantName }) =>
  apiRequest('/api/favorites', {
    method: 'POST',
    body: JSON.stringify({ menuId, menuName, restaurantName }),
  });

export const removeFavoriteByMenuId = async (menuId) =>
  apiRequest(`/api/favorites/${menuId}`, { method: 'DELETE' });
