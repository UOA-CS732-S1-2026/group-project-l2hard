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
import {
  createTestMenu,
  createTestRestaurant,
  createTestUser,
} from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

const createRestaurantWithMenu = async (restaurantOverrides = {}, menuOverrides = {}) => {
  const restaurant = await createTestRestaurant(restaurantOverrides);
  const menu = await createTestMenu(restaurant._id, menuOverrides);

  return { restaurant, menu };
};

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

  it('should add a menu item to favorites', async () => {
    const user = await createTestUser();
    const { menu } = await createRestaurantWithMenu();
    const token = createTokenForUser(user);

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ menuId: menu._id });

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('收藏成功');
    expect(String(response.body.data.menuId)).toBe(String(menu._id));
  });

  it('should return 400 when menuId is missing', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('menuId or menuName is required');
  });

  it('should return 400 when menuId format is invalid', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ menuId: 'bad-id' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Invalid menuId format');
  });

  it('should return 404 when menu item does not exist', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);
    const missingMenuId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ menuId: missingMenuId });

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Menu item not found');
  });

  it('should return 409 when menu item is already favorited', async () => {
    const user = await createTestUser();
    const { menu } = await createRestaurantWithMenu();
    const token = createTokenForUser(user);

    await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ menuId: menu._id });

    const response = await request(app)
      .post('/api/favorites')
      .set(authHeader(token))
      .send({ menuId: menu._id });

    expect(response.status).toBe(409);
    expect(response.body.msg).toBe('Menu item is already in favorites');
  });

  it('should return current user favorites with menu and restaurant summary', async () => {
    const user = await createTestUser();
    const { restaurant, menu } = await createRestaurantWithMenu(
      { name: 'Favorite Sushi' },
      { name: 'Salmon Nigiri', category: 'sushi', price: 9.5 }
    );
    const token = createTokenForUser(user);
    await Favorite.create({ userId: user._id, menuId: menu._id });

    const response = await request(app)
      .get('/api/favorites')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].menu.name).toBe('Salmon Nigiri');
    expect(response.body.data[0].menu.category).toBe('sushi');
    expect(response.body.data[0].menu.price).toBe(9.5);
    expect(response.body.data[0].menu.restaurant.name).toBe('Favorite Sushi');
    expect(String(response.body.data[0].menu.restaurantId)).toBe(String(restaurant._id));
  });

  it('should only return favorites for the current user', async () => {
    const currentUser = await createTestUser({
      username: 'currentuser',
      email: 'current@example.com',
    });
    const otherUser = await createTestUser({
      username: 'otheruser',
      email: 'other@example.com',
    });
    const { menu: currentMenu } = await createRestaurantWithMenu(
      { name: 'Current User Cafe' },
      { name: 'Current User Bowl' }
    );
    const { menu: otherMenu } = await createRestaurantWithMenu(
      { name: 'Other User Cafe' },
      { name: 'Other User Bowl' }
    );
    const token = createTokenForUser(currentUser);

    await Favorite.create({ userId: currentUser._id, menuId: currentMenu._id });
    await Favorite.create({ userId: otherUser._id, menuId: otherMenu._id });

    const response = await request(app)
      .get('/api/favorites')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].menu.name).toBe('Current User Bowl');
  });

  it('should remove a favorite', async () => {
    const user = await createTestUser();
    const { menu } = await createRestaurantWithMenu();
    const token = createTokenForUser(user);
    await Favorite.create({ userId: user._id, menuId: menu._id });

    const response = await request(app)
      .delete(`/api/favorites/${menu._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('已取消收藏');

    const favoriteCount = await Favorite.countDocuments({ userId: user._id });
    expect(favoriteCount).toBe(0);
  });

  it('should return 400 when deleting with an invalid menuId', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);

    const response = await request(app)
      .delete('/api/favorites/bad-id')
      .set(authHeader(token));

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Invalid menuId format');
  });

  it('should return 404 when removing missing favorite', async () => {
    const user = await createTestUser();
    const { menu } = await createRestaurantWithMenu();
    const token = createTokenForUser(user);

    const response = await request(app)
      .delete(`/api/favorites/${menu._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Favorite not found');
  });

  it("should not remove another user's favorite", async () => {
    const owner = await createTestUser({
      username: 'owneruser',
      email: 'owner@example.com',
    });
    const otherUser = await createTestUser({
      username: 'otheruser',
      email: 'other@example.com',
    });
    const { menu } = await createRestaurantWithMenu();
    const otherToken = createTokenForUser(otherUser);

    await Favorite.create({ userId: owner._id, menuId: menu._id });

    const response = await request(app)
      .delete(`/api/favorites/${menu._id}`)
      .set(authHeader(otherToken));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Favorite not found');

    const ownerFavoriteCount = await Favorite.countDocuments({ userId: owner._id });
    expect(ownerFavoriteCount).toBe(1);
  });
});
