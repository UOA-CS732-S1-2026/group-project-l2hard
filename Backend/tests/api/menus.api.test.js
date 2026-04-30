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
} from './helpers/fixtures.js';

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

  it('should return all menus', async () => {
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id, { name: 'Chicken Sushi' });
    await createTestMenu(restaurant._id, { name: 'Beef Rice', category: 'rice', price: 15 });

    const response = await request(app).get('/api/menus');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.menus).toHaveLength(2);
  });

  it('should filter menus by restaurantId', async () => {
    const sushiRestaurant = await createTestRestaurant({ name: 'Sushi House' });
    const burgerRestaurant = await createTestRestaurant({
      name: 'Burger Bar',
      cuisineTypes: ['western'],
    });
    await createTestMenu(sushiRestaurant._id, { name: 'Chicken Sushi' });
    await createTestMenu(burgerRestaurant._id, { name: 'Cheeseburger', category: 'burger' });

    const response = await request(app).get(`/api/menus?restaurantId=${sushiRestaurant._id}`);

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.menus[0].name).toBe('Chicken Sushi');
  });

  it('should filter menus by category', async () => {
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id, { name: 'Chicken Sushi', category: 'sushi' });
    await createTestMenu(restaurant._id, { name: 'Beef Rice', category: 'rice' });

    const response = await request(app).get('/api/menus?category=rice');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.menus[0].category).toBe('rice');
  });

  it('should filter menus by price range', async () => {
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id, { name: 'Cheap Soup', category: 'soup', price: 6 });
    await createTestMenu(restaurant._id, { name: 'Lunch Rice', category: 'rice', price: 14 });
    await createTestMenu(restaurant._id, { name: 'Premium Platter', category: 'sushi', price: 28 });

    const response = await request(app).get('/api/menus?minPrice=10&maxPrice=20');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.menus[0].name).toBe('Lunch Rice');
  });

  it('should search menus by name', async () => {
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id, { name: 'Chicken Sushi' });
    await createTestMenu(restaurant._id, { name: 'Beef Rice', category: 'rice' });

    const response = await request(app).get('/api/menus/search/query?q=chicken');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.menus[0].name).toBe('Chicken Sushi');
  });

  it('should return 400 when menu search query is missing', async () => {
    const response = await request(app).get('/api/menus/search/query');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Search query is required');
  });

  it('should return a menu by id', async () => {
    const restaurant = await createTestRestaurant();
    const menu = await createTestMenu(restaurant._id, { name: 'Lookup Sushi' });

    const response = await request(app).get(`/api/menus/${menu._id}`);

    expect(response.status).toBe(200);
    expect(response.body.menu.name).toBe('Lookup Sushi');
  });

  it('should return 400 when menu id format is invalid', async () => {
    const response = await request(app).get('/api/menus/not-a-valid-id');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid ID format');
  });

  it('should return 404 when menu does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId();

    const response = await request(app).get(`/api/menus/${missingId}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Menu item not found');
  });

  it('should create a menu', async () => {
    const restaurant = await createTestRestaurant();

    const response = await request(app)
      .post('/api/menus')
      .send(buildMenuPayload(restaurant._id, { name: 'New Sushi' }));

    expect(response.status).toBe(201);
    expect(response.body.menu.name).toBe('New Sushi');
  });

  it('should return 400 when creating menu without required fields', async () => {
    const response = await request(app)
      .post('/api/menus')
      .send({ name: 'Incomplete Menu' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Missing required fields: restaurantId, name, category, price');
  });

  it('should return 404 when creating menu for missing restaurant', async () => {
    const missingRestaurantId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post('/api/menus')
      .send(buildMenuPayload(missingRestaurantId, { name: 'No Restaurant Menu' }));

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Restaurant not found');
  });

  it('should return 400 when creating menu with negative price', async () => {
    const restaurant = await createTestRestaurant();

    const response = await request(app)
      .post('/api/menus')
      .send(buildMenuPayload(restaurant._id, { price: -1 }));

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Price must be a non-negative number');
  });

  it('should update a menu', async () => {
    const restaurant = await createTestRestaurant();
    const menu = await createTestMenu(restaurant._id, { name: 'Old Menu', price: 12 });

    const response = await request(app)
      .put(`/api/menus/${menu._id}`)
      .send({ name: 'Updated Menu', price: 14 });

    expect(response.status).toBe(200);
    expect(response.body.menu.name).toBe('Updated Menu');
    expect(response.body.menu.price).toBe(14);
  });

  it('should return 400 when updating menu with negative price', async () => {
    const restaurant = await createTestRestaurant();
    const menu = await createTestMenu(restaurant._id);

    const response = await request(app)
      .put(`/api/menus/${menu._id}`)
      .send({ price: -2 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Price must be a non-negative number');
  });

  it('should delete a menu', async () => {
    const restaurant = await createTestRestaurant();
    const menu = await createTestMenu(restaurant._id);

    const response = await request(app).delete(`/api/menus/${menu._id}`);

    expect(response.status).toBe(200);

    const deletedMenu = await Menu.findById(menu._id);
    expect(deletedMenu).toBeNull();
  });

  it('should return category statistics', async () => {
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id, { name: 'Chicken Sushi', category: 'sushi', price: 12 });
    await createTestMenu(restaurant._id, { name: 'Salmon Sushi', category: 'sushi', price: 16 });
    await createTestMenu(restaurant._id, { name: 'Beef Rice', category: 'rice', price: 14 });

    const response = await request(app).get('/api/menus/stats/categories');
    const sushiStats = response.body.stats.find((item) => item._id === 'sushi');

    expect(response.status).toBe(200);
    expect(sushiStats.count).toBe(2);
    expect(sushiStats.avgPrice).toBe(14);
  });
});
