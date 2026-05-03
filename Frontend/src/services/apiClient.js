import { clearAuth, getToken } from '../utils/auth.js';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const buildUrl = (path) => `${API_BASE_URL}${path}`;

export const buildAuthHeaders = () => {
  const token = getToken();

  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const parseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
};

export const apiRequest = async (path, { method = 'GET', body, auth = false, headers = {} } = {}) => {
  const response = await fetch(buildUrl(path), {
    method,
    headers: {
      ...(auth ? buildAuthHeaders() : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await parseBody(response);

  if (response.status === 401 && auth) {
    clearAuth();
  }

  if (!response.ok) {
    throw new Error(data?.msg || data?.message || data?.error || 'Request failed');
  }

  return data;
};
