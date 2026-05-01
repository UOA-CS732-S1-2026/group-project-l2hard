import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../src/app.js';
import Favorite from '../../src/models/Favorite.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import { createTestRestaurant, createTestUser } from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

describe('Favorites API', () => {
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
    const response = await request(app).get('/api/favorites');

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should add a restaurant to favorites', async () => {
    const user = await createTestUser();
    const restaurant = await createTestRestaurant();
    const token = createTokenForUser(user);

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ restaurantId: restaurant._id });

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('收藏成功');
    expect(String(response.body.data.restaurantId)).toBe(String(restaurant._id));
  });

  it('should return 400 when restaurantId is missing', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('restaurantId is required');
  });

  it('should return 400 when restaurantId format is invalid', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ restaurantId: 'bad-id' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Invalid restaurantId format');
  });

  it('should return 404 when restaurant does not exist', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);
    const missingRestaurantId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ restaurantId: missingRestaurantId });

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Restaurant not found');
  });

  it('should return 409 when restaurant is already favorited', async () => {
    const user = await createTestUser();
    const restaurant = await createTestRestaurant();
    const token = createTokenForUser(user);

    await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ restaurantId: restaurant._id });

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ restaurantId: restaurant._id });

    expect(response.status).toBe(409);
    expect(response.body.msg).toBe('Restaurant is already in favorites');
  });

  it('should return current user favorites with restaurant summary', async () => {
    const user = await createTestUser();
    const restaurant = await createTestRestaurant({ name: 'Favorite Sushi' });
    const token = createTokenForUser(user);
    await Favorite.create({ userId: user._id, restaurantId: restaurant._id });

    const response = await request(app)
      .get('/api/favorites')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].restaurant.name).toBe('Favorite Sushi');
  });

  it('should remove a favorite', async () => {
    const user = await createTestUser();
    const restaurant = await createTestRestaurant();
    const token = createTokenForUser(user);
    await Favorite.create({ userId: user._id, restaurantId: restaurant._id });

    const response = await request(app)
      .delete(`/api/favorites/${restaurant._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('已取消收藏');

    const favoriteCount = await Favorite.countDocuments({ userId: user._id });
    expect(favoriteCount).toBe(0);
  });

  it('should return 404 when removing missing favorite', async () => {
    const user = await createTestUser();
    const restaurant = await createTestRestaurant();
    const token = createTokenForUser(user);

    const response = await request(app)
      .delete(`/api/favorites/${restaurant._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Favorite not found');
  });
});
