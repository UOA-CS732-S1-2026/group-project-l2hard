import { apiRequest } from './apiClient.js';

export const loginWithPassword = ({ email, password }) =>
  apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });

export const loginWithGoogle = ({ idToken }) =>
  apiRequest('/api/auth/google', {
    method: 'POST',
    body: { idToken },
  });

export const sendRegisterCode = ({ email }) =>
  apiRequest('/api/auth/send-code', {
    method: 'POST',
    body: { email },
  });

export const verifyCodeAndRegister = ({
  email,
  code,
  username,
  password,
  avatar,
  role = 'user',
  adminSetupCode = '',
}) =>
  apiRequest('/api/auth/verify-code', {
    method: 'POST',
    body: {
      email,
      code,
      username,
      password,
      avatar,
      role,
      adminSetupCode,
    },
  });

export const sendPasswordResetCode = ({ email }) =>
  apiRequest('/api/auth/forgot-password/send-code', {
    method: 'POST',
    body: { email },
  });

export const resetPasswordWithCode = ({ email, code, newPassword }) =>
  apiRequest('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: { email, code, newPassword },
  });


export const getCurrentUser = () =>
  apiRequest('/api/auth/me', { auth: true });
