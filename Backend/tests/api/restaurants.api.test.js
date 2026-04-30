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
  buildRestaurantPayload,
  createTestMenu,
  createTestRestaurant,
} from './helpers/fixtures.js';

describe('Restaurants API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should return all restaurants', async () => {
    await createTestRestaurant({ name: 'Sushi House' });
    await createTestRestaurant({
      name: 'Burger Bar',
      cuisineTypes: ['western'],
      priceRange: 'medium',
    });

    const response = await request(app).get('/api/restaurants');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.restaurants).toHaveLength(2);
  });

  it('should filter restaurants by priceRange', async () => {
    await createTestRestaurant({ name: 'Cheap Sushi', priceRange: 'low' });
    await createTestRestaurant({ name: 'Premium Steak', priceRange: 'high' });

    const response = await request(app).get('/api/restaurants?priceRange=low');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.restaurants[0].name).toBe('Cheap Sushi');
  });

  it('should filter restaurants by cuisineType', async () => {
    await createTestRestaurant({
      name: 'Sushi House',
      cuisineTypes: ['japanese', 'asian'],
    });
    await createTestRestaurant({
      name: 'Burger Bar',
      cuisineTypes: ['western'],
    });

    const response = await request(app).get('/api/restaurants?cuisineType=japanese');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.restaurants[0].cuisineTypes).toContain('japanese');
  });

  it('should search restaurants by name', async () => {
    await createTestRestaurant({ name: 'Campus Sushi' });
    await createTestRestaurant({ name: 'Burger Bar', cuisineTypes: ['western'] });

    const response = await request(app).get('/api/restaurants/search/query?q=sushi');

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.restaurants[0].name).toBe('Campus Sushi');
  });

  it('should return 400 when restaurant search query is missing', async () => {
    const response = await request(app).get('/api/restaurants/search/query');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Search query is required');
  });

  it('should return a restaurant by id', async () => {
    const restaurant = await createTestRestaurant({ name: 'Lookup Sushi' });

    const response = await request(app).get(`/api/restaurants/${restaurant._id}`);

    expect(response.status).toBe(200);
    expect(response.body.restaurant.name).toBe('Lookup Sushi');
  });

  it('should return 400 when restaurant id format is invalid', async () => {
    const response = await request(app).get('/api/restaurants/not-a-valid-id');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid ID format');
  });

  it('should return 404 when restaurant does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId();

    const response = await request(app).get(`/api/restaurants/${missingId}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Restaurant not found');
  });

  it('should return restaurant menus with filters', async () => {
    const restaurant = await createTestRestaurant({ name: 'Menu Sushi' });
    await createTestMenu(restaurant._id, { name: 'Chicken Sushi', category: 'sushi', price: 12 });
    await createTestMenu(restaurant._id, { name: 'Premium Sushi', category: 'sushi', price: 28 });
    await createTestMenu(restaurant._id, { name: 'Miso Soup', category: 'soup', price: 6 });

    const response = await request(app).get(
      `/api/restaurants/${restaurant._id}/menus?category=sushi&maxPrice=15`
    );

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.menus[0].name).toBe('Chicken Sushi');
  });

  it('should create a restaurant', async () => {
    const response = await request(app)
      .post('/api/restaurants')
      .send(buildRestaurantPayload({ name: 'New Sushi House' }));

    expect(response.status).toBe(201);
    expect(response.body.restaurant.name).toBe('New Sushi House');
  });

  it('should return 400 when creating restaurant without required fields', async () => {
    const response = await request(app)
      .post('/api/restaurants')
      .send({ name: 'Incomplete Restaurant' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Missing required fields: name, location, cuisineTypes');
  });

  it('should return 409 when creating duplicate restaurant name', async () => {
    await createTestRestaurant({ name: 'Duplicate Sushi' });

    const response = await request(app)
      .post('/api/restaurants')
      .send(buildRestaurantPayload({ name: 'Duplicate Sushi' }));

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Restaurant with this name already exists');
  });

  it('should update a restaurant', async () => {
    const restaurant = await createTestRestaurant({ name: 'Old Name' });

    const response = await request(app)
      .put(`/api/restaurants/${restaurant._id}`)
      .send({ name: 'Updated Name', priceRange: 'medium' });

    expect(response.status).toBe(200);
    expect(response.body.restaurant.name).toBe('Updated Name');
    expect(response.body.restaurant.priceRange).toBe('medium');
  });

  it('should delete restaurant and its menus', async () => {
    const restaurant = await createTestRestaurant({ name: 'Delete Sushi' });
    await createTestMenu(restaurant._id);

    const response = await request(app).delete(`/api/restaurants/${restaurant._id}`);

    expect(response.status).toBe(200);

    const remainingMenus = await Menu.find({ restaurantId: restaurant._id });
    expect(remainingMenus).toHaveLength(0);
  });
});
