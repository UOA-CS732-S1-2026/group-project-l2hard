import { apiRequest } from './apiClient.js';

export const loginWithPassword = async ({ email, password }) =>
  apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const loginWithGoogle = async ({ idToken }) =>
  apiRequest('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });

export const sendRegisterCode = async ({ email }) =>
  apiRequest('/api/auth/send-code', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

export const verifyCodeAndRegister = async ({ email, code, username, password, avatar }) =>
  apiRequest('/api/auth/verify-code', {
    method: 'POST',
    body: JSON.stringify({ email, code, username, password, avatar }),
  });

export const getCurrentUser = async () => apiRequest('/api/users/me');
