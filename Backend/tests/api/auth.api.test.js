import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import { createTestUser } from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

describe('Auth API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should login with valid email and password', async () => {
    await createTestUser({
      username: 'loginuser',
      email: 'login@example.com',
      password: 'password123',
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('Login successful');
    expect(response.body.data.token).toBeTruthy();
    expect(response.body.data.user.email).toBe('login@example.com');
  });

  it('should return 400 when login fields are missing', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Email and password are required');
  });

  it('should return 401 when login password is invalid', async () => {
    await createTestUser({
      username: 'wrongpassword',
      email: 'wrong@example.com',
      password: 'password123',
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'wrong@example.com',
        password: 'badpassword',
      });

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Invalid email or password');
  });

  it('should return 401 when /api/users/me has no token', async () => {
    const response = await request(app).get('/api/users/me');

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should return current user with a valid token', async () => {
    const user = await createTestUser({
      username: 'currentuser',
      email: 'current@example.com',
    });
    const token = createTokenForUser(user);

    const response = await request(app)
      .get('/api/users/me')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe('current@example.com');
    expect(response.body.data.username).toBe('currentuser');
  });

  it('should return 401 when token is invalid', async () => {
    const response = await request(app)
      .get('/api/users/me')
      .set(authHeader('invalid-token'));

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Invalid token');
  });
});
