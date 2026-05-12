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

const createUserToken = async () => {
  const user = await createTestUser({
    username: 'ragregularuser',
    email: 'ragregular@example.com',
    role: 'user',
  });

  return createTokenForUser(user);
};

describe('RAG API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should require admin access to reindex RAG data', async () => {
    const noTokenResponse = await request(app).post('/api/rag/reindex');
    expect(noTokenResponse.status).toBe(401);
    expect(noTokenResponse.body.msg).toBe('Missing or invalid authorization header');

    const userToken = await createUserToken();
    const userResponse = await request(app)
      .post('/api/rag/reindex')
      .set(authHeader(userToken));

    expect(userResponse.status).toBe(403);
    expect(userResponse.body.msg).toBe('Forbidden: admin access required');
  });

  it('should require admin access to run debug RAG search', async () => {
    const noTokenResponse = await request(app)
      .post('/api/rag/search/debug')
      .send({ query: 'noodles' });
    expect(noTokenResponse.status).toBe(401);
    expect(noTokenResponse.body.msg).toBe('Missing or invalid authorization header');

    const userToken = await createUserToken();
    const userResponse = await request(app)
      .post('/api/rag/search/debug')
      .set(authHeader(userToken))
      .send({ query: 'noodles' });

    expect(userResponse.status).toBe(403);
    expect(userResponse.body.msg).toBe('Forbidden: admin access required');
  });
});
