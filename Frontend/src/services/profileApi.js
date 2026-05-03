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

export const getProfile = async () => {
  const response = await fetch(`${API_BASE_URL}/api/profile`, {
    method: 'GET',
    headers: buildAuthHeaders(),
  });

  return parseJsonResponse(response);
};

export const updateProfile = async (payload) => {
  const response = await fetch(`${API_BASE_URL}/api/profile`, {
    method: 'PUT',
    headers: buildAuthHeaders(),
    body: JSON.stringify(payload),
  });

  return parseJsonResponse(response);
};