export const TOKEN_KEY = 'token';
export const USER_KEY = 'user';

const emitAuthChange = () => {
  window.dispatchEvent(new Event('forkcast-auth-change'));
};

export const saveAuth = ({ token, user }, options = {}) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (!options.silent) emitAuthChange();
};

export const clearAuth = (options = {}) => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  if (!options.silent) emitAuthChange();
};

export const getToken = () => {
  return localStorage.getItem(TOKEN_KEY) || '';
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const isLoggedIn = () => {
  return Boolean(getToken() && getStoredUser());
};