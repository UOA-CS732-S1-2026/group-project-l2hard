import { apiRequest } from './apiClient.js';

export const getFavorites = () => apiRequest('/api/favorites', { auth: true });

export const addFavoriteByMenuId = ({ menuId, menuName, restaurantName }) =>
  apiRequest('/api/favorites', {
    method: 'POST',
    auth: true,
    body: { menuId, menuName, restaurantName },
  });

export const removeFavoriteByMenuId = (menuId) =>
  apiRequest(`/api/favorites/${menuId}`, {
    method: 'DELETE',
    auth: true,
  });
