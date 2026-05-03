const createConfigError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw createConfigError('JWT_SECRET is required');
  }

  return secret;
};

export const getAdminRegistrationCode = () => {
  const code = process.env.ADMIN_REGISTRATION_CODE;

  if (!code) {
    throw createConfigError('Admin registration is not configured', 403);
  }

  return code;
};
