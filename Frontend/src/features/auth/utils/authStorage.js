/**
 * File responsibility: Provide a stable auth storage boundary for context and tests.
 */
import { clearAuth, getStoredUser, getToken, saveAuth } from '../../../utils/auth.js';

export const getStoredAuth = () => ({
  token: getToken(),
  user: getStoredUser(),
});

export const setStoredAuth = ({ token, user }, options) => saveAuth({ token, user }, options);

export const clearStoredAuth = (options) => clearAuth(options);
