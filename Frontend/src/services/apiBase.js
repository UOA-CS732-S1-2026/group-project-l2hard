const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL || '';

if (import.meta.env.PROD && !rawApiBaseUrl) {
  console.warn('VITE_API_BASE_URL is missing in production. Requests will use the current origin.');
}

export const API_BASE_URL = rawApiBaseUrl.replace(/\/$/, '');

export const apiUrl = (path) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};
