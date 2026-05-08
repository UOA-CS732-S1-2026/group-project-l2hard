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
import UserProfile from '../../src/models/UserProfile.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import { createTestUser } from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

describe('Profile API', () => {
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
    const response = await request(app).get('/api/profile');

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should create and return a default profile for current user', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .get('/api/profile')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.defaultBudget).toBe(20);
    expect(response.body.data.defaultMinBudget).toBe(5);
    expect(response.body.data.defaultMaxBudget).toBe(20);
    expect(response.body.data.defaultDistance).toBe(10);
    expect(response.body.data.preferredModifiers).toEqual([]);

    const profileCount = await UserProfile.countDocuments({ userId: user._id });
    expect(profileCount).toBe(1);
  });

  it('should update profile preferences', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .put('/api/profile')
      .set(authHeader(token))
      .send({
        preferredCuisine: [' japanese ', 'asian'],
        favoriteFoodCategories: ['sushi', ' rice '],
        defaultMinBudget: 8,
        defaultMaxBudget: 22,
        defaultBudget: 15,
        defaultDistance: 2,
        preferredModifiers: [' spicy ', 'vegetarian'],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.preferredCuisine).toEqual(['japanese', 'asian']);
    expect(response.body.data.favoriteFoodCategories).toEqual(['sushi', 'rice']);
    expect(response.body.data.defaultBudget).toBe(22);
    expect(response.body.data.defaultMinBudget).toBe(8);
    expect(response.body.data.defaultMaxBudget).toBe(22);
    expect(response.body.data.defaultDistance).toBe(5);
    expect(response.body.data.preferredModifiers).toEqual(['spicy', 'vegetarian']);
  });

  it('should return 400 when preferredCuisine is not an array', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .put('/api/profile')
      .set(authHeader(token))
      .send({ preferredCuisine: 'japanese' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('preferredCuisine must be an array');
  });

  it('should return 400 when favoriteFoodCategories is not an array', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .put('/api/profile')
      .set(authHeader(token))
      .send({ favoriteFoodCategories: 'sushi' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('favoriteFoodCategories must be an array');
  });

  it('should return 400 when preferredModifiers is not an array', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .put('/api/profile')
      .set(authHeader(token))
      .send({ preferredModifiers: 'spicy' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('preferredModifiers must be an array');
  });

  it('should return 400 when defaultBudget is negative', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .put('/api/profile')
      .set(authHeader(token))
      .send({ defaultBudget: -1 });

    expect(response.status).toBe(400);
    expect(response.body.msg).toContain('defaultBudget');
  });
});
