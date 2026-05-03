import { clearAuth, getToken } from '../utils/auth.js';
import { API_BASE_URL, apiUrl } from './apiBase.js';

export { API_BASE_URL, apiUrl };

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
  const response = await fetch(apiUrl(path), {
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
