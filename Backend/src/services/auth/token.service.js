import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../../config/auth.config.js';

export const signAuthToken = (userId) => {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: '30d',
  });
};

export const verifyAuthToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};
