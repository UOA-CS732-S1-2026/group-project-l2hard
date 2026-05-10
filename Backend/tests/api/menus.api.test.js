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
import Menu from '../../src/models/Menu.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import {
  buildMenuPayload,
  createTestMenu,
  createTestRestaurant,
  createTestUser,
} from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

const createAdminToken = async () => {
  const admin = await createTestUser({
    username: 'adminuser',
    email: 'admin@example.com',
    role: 'admin',
  });

  return createTokenForUser(admin);
};

const createUserToken = async () => {
  const user = await createTestUser({
    username: 'regularuser',
    email: 'regular@example.com',
    role: 'user',
  });

  return createTokenForUser(user);
};

const createRestaurantWithMenu = async (menuOverrides = {}) => {
  const restaurant = await createTestRestaurant();
  const menu = await createTestMenu(restaurant._id, menuOverrides);

  return { restaurant, menu };
};

describe('Menus API', () => {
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
    const { menu } = await createRestaurantWithMenu();

    const response = await request(app).get(`/api/menus/${menu._id}`);

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should return 403 for non-admin users', async () => {
    const { menu } = await createRestaurantWithMenu();
    const token = await createUserToken();

    const response = await request(app)
      .get(`/api/menus/${menu._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(403);
    expect(response.body.msg).toBe('Forbidden: admin access required');
  });

  it('should return a menu by id', async () => {
    const token = await createAdminToken();
    const { menu } = await createRestaurantWithMenu({ name: 'Chicken Burger' });

    const response = await request(app)
      .get(`/api/menus/${menu._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Chicken Burger');
    expect(response.body.data.price).toBe(12);
  });

  it('should return 404 for an invalid menu id', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .get('/api/menus/not-an-id')
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Menu item not found');
  });

  it('should create a menu item', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant();

    const response = await request(app)
      .post('/api/menus')
      .set(authHeader(token))
      .send(buildMenuPayload(restaurant._id, { name: 'Created Burger' }));

    expect(response.status).toBe(201);
    expect(response.body.msg).toBe('Menu created successfully');
    expect(response.body.data.name).toBe('Created Burger');
    expect(String(response.body.data.restaurantId)).toBe(String(restaurant._id));
  });

  it('should return 400 when creating a menu with missing fields', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .post('/api/menus')
      .set(authHeader(token))
      .send({ name: 'Incomplete Menu' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Missing required fields: restaurantId, name, category, price');
  });

  it('should return 400 when creating a menu with invalid restaurantId format', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .post('/api/menus')
      .set(authHeader(token))
      .send({
        restaurantId: 'bad-id',
        name: 'Bad Restaurant Menu',
        category: 'burger',
        price: 10,
      });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Invalid restaurantId format');
  });

  it('should return 404 when creating a menu for a missing restaurant', async () => {
    const token = await createAdminToken();
    const missingRestaurantId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post('/api/menus')
      .set(authHeader(token))
      .send(buildMenuPayload(missingRestaurantId, { name: 'Missing Restaurant Menu' }));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Restaurant not found');
  });

  it('should update a menu item', async () => {
    const token = await createAdminToken();
    const { menu } = await createRestaurantWithMenu({ name: 'Original Menu' });

    const response = await request(app)
      .put(`/api/menus/${menu._id}`)
      .set(authHeader(token))
      .send({
        name: 'Updated Menu',
        price: 15,
        isAvailable: false,
      });

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('Menu updated successfully');
    expect(response.body.data.name).toBe('Updated Menu');
    expect(response.body.data.price).toBe(15);
    expect(response.body.data.isAvailable).toBe(false);
  });

  it('should return 400 when updating a menu with invalid price', async () => {
    const token = await createAdminToken();
    const { menu } = await createRestaurantWithMenu();

    const response = await request(app)
      .put(`/api/menus/${menu._id}`)
      .set(authHeader(token))
      .send({ price: -1 });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('price must be a non-negative number');
  });

  it('should return 404 when updating a menu to a missing restaurant', async () => {
    const token = await createAdminToken();
    const { menu } = await createRestaurantWithMenu();
    const missingRestaurantId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .put(`/api/menus/${menu._id}`)
      .set(authHeader(token))
      .send({ restaurantId: missingRestaurantId });

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Restaurant not found');
  });

  it('should delete a menu item', async () => {
    const token = await createAdminToken();
    const { menu } = await createRestaurantWithMenu();

    const response = await request(app)
      .delete(`/api/menus/${menu._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('Menu deleted successfully');
    expect(await Menu.countDocuments({ _id: menu._id })).toBe(0);
  });

  it('should build homepage category options from linked menu restaurant ids', async () => {
    const previousOpenOnly = process.env.FORKCAST_RECOMMEND_OPEN_ONLY;
    process.env.FORKCAST_RECOMMEND_OPEN_ONLY = 'false';
    try {
      const restaurant = await createTestRestaurant();
      const menuItems = [
        { name: 'Spicy Beef Noodles', category: 'noodles', primaryDishType: 'noodles' },
        { name: 'Chicken Katsu Bento', category: 'bento', primaryDishType: 'bento' },
        { name: 'Crispy Chicken Burger', category: 'burger', primaryDishType: 'burger' },
        { name: 'Pork Gyoza', category: 'gyoza', primaryDishType: 'gyoza' },
      ];

      await Promise.all(menuItems.map((item) => createTestMenu(restaurant._id, item)));

      const response = await request(app).get('/api/menus/homepage/options');

      expect(response.status).toBe(200);
      expect(response.body.categoryOptions.length).toBeGreaterThan(3);
      expect(response.body.categoryOptions.map((option) => option.id)).not.toEqual(['rice', 'noodles', 'drinks']);
    } finally {
      if (previousOpenOnly === undefined) {
        delete process.env.FORKCAST_RECOMMEND_OPEN_ONLY;
      } else {
        process.env.FORKCAST_RECOMMEND_OPEN_ONLY = previousOpenOnly;
      }
    }
  });

  it('should return 404 when deleting a missing menu item', async () => {
    const token = await createAdminToken();
    const missingMenuId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .delete(`/api/menus/${missingMenuId}`)
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Menu item not found');
  });
});
