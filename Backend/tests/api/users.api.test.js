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

describe('Users API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should return 401 without token', async () => {
    const response = await request(app).get('/api/users/me');

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should return current user details with a valid token', async () => {
    const user = await createTestUser({
      username: 'routeuser',
      email: 'routeuser@example.com',
      role: 'admin',
      avatar: '/avatar.png',
    });
    const token = createTokenForUser(user);

    const response = await request(app)
      .get('/api/users/me')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.username).toBe('routeuser');
    expect(response.body.data.email).toBe('routeuser@example.com');
    expect(response.body.data.role).toBe('admin');
    expect(response.body.data.avatar).toBe('/avatar.png');
    expect(response.body.data.password).toBeUndefined();
  });

  it('should return 401 when token user no longer exists', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);
    await user.deleteOne();

    const response = await request(app)
      .get('/api/users/me')
      .set(authHeader(token));

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('User not found');
  });
});
