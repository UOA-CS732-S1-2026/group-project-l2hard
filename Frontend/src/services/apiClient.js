import { clearAuth, getToken } from '../utils/auth.js';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const buildUrl = (path) => {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

const safeParseJson = async (response) => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch (error) {
    return { parseError: error.message, rawBody: text };
  }
};

export const apiRequest = async (path, options = {}) => {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(buildUrl(path), {
    ...options,
    headers,
  });

  const data = await safeParseJson(response);

  if (data?.parseError) {
    throw new Error('Invalid JSON response from server');
  }

  if (response.status === 401) {
    clearAuth();
    throw new Error(data?.msg || data?.message || 'Session expired. Please sign in again.');
  }

  if (!response.ok) {
    throw new Error(data?.msg || data?.error || data?.message || 'Request failed');
  }

  return data;
};
