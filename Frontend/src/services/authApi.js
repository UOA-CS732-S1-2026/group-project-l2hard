const API_BASE_URL = 'http://localhost:3000';

const defaultHeaders = {
  'Content-Type': 'application/json',
};

const parseJsonResponse = async (response) => {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.msg || data?.error || data?.message || 'Request failed');
  }

  return data;
};

export const loginWithPassword = async ({ email, password }) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ email, password }),
  });

  return parseJsonResponse(response);
};

export const loginWithGoogle = async ({ idToken }) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ idToken }),
  });

  return parseJsonResponse(response);
};

export const sendRegisterCode = async ({ email }) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/send-code`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({ email }),
  });

  return parseJsonResponse(response);
};

export const verifyCodeAndRegister = async ({
  email,
  code,
  username,
  password,
  avatar,
  role = 'user',
}) => {
  const response = await fetch(`${API_BASE_URL}/api/auth/verify-code`, {
    method: 'POST',
    headers: defaultHeaders,
    body: JSON.stringify({
      email,
      code,
      username,
      password,
      avatar,
      role,
    }),
  });

  return parseJsonResponse(response);
};