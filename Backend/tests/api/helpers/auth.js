import jwt from 'jsonwebtoken';

export const createTokenForUser = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET || 'test_jwt_secret',
    { expiresIn: '1h' }
  );
};

export const authHeader = (token) => ({
  Authorization: `Bearer ${token}`,
});
