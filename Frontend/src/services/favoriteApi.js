import { getToken, clearAuth } from '../utils/auth.js';

const API_BASE_URL = 'http://localhost:3000';

const buildAuthHeaders = () => {
  const token = getToken();

  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const parseJsonResponse = async (response) => {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (response.status === 401) {
    clearAuth();
    throw new Error(
      data?.msg || data?.message || 'Session expired. Please sign in again.'
    );
  }

  if (!response.ok) {
    throw new Error(data?.msg || data?.message || data?.error || 'Request failed');
  }

  return data;
};

export const getFavorites = async () => {
  const response = await fetch(`${API_BASE_URL}/api/favorites`, {
    method: 'GET',
    headers: buildAuthHeaders(),
  });

  return parseJsonResponse(response);
};

export const addFavoriteByMenuId = async ({
  menuId,
  menuName,
  restaurantName,
}) => {
  const response = await fetch(`${API_BASE_URL}/api/favorites`, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({
      menuId,
      menuName,
      restaurantName,
    }),
  });

  return parseJsonResponse(response);
};

export const removeFavoriteByMenuId = async (menuId) => {
  const response = await fetch(`${API_BASE_URL}/api/favorites/${menuId}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(),
  });

  return parseJsonResponse(response);
};