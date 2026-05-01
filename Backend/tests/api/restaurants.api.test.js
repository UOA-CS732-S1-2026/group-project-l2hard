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
import Restaurant from '../../src/models/Restaurant.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import {
  buildRestaurantPayload,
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

const locationWithDistance = (distanceFromCampus, address = '1 Test Street') => ({
  address,
  geo: {
    type: 'Point',
    coordinates: [174.7633, -36.8485],
  },
  distanceFromCampus,
  googleMapsUrl: `https://maps.google.com/?q=${encodeURIComponent(address)}`,
});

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

  it('should return 401 without token', async () => {
    const response = await request(app).get('/api/restaurants');

    expect(response.status).toBe(401);
    expect(response.body.msg).toBe('Missing or invalid authorization header');
  });

  it('should return 403 for non-admin users', async () => {
    const token = await createUserToken();

    const response = await request(app)
      .get('/api/restaurants')
      .set(authHeader(token));

    expect(response.status).toBe(403);
    expect(response.body.msg).toBe('Forbidden: admin access required');
  });

  it('should list restaurants and apply documented filters', async () => {
    const token = await createAdminToken();
    await createTestRestaurant({
      name: 'Campus Sushi',
      location: locationWithDistance(0.4, 'Campus Road'),
      cuisineTypes: ['japanese', 'asian'],
      derivedCuisineTypes: ['japanese', 'asian'],
      priceRange: 'low',
      isCampusVendor: true,
    });
    await createTestRestaurant({
      name: 'Far Burger',
      location: locationWithDistance(2.5, 'Far Street'),
      cuisineTypes: ['western'],
      derivedCuisineTypes: ['western'],
      priceRange: 'medium',
      isCampusVendor: false,
    });

    const response = await request(app)
      .get('/api/restaurants')
      .query({
        keyword: 'Campus',
        cuisine: 'japanese',
        maxDistance: '1',
        priceRange: 'low',
        isCampusVendor: 'true',
      })
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].name).toBe('Campus Sushi');
    expect(response.body.data[0].location.distanceFromCampus).toBe(0.4);
  });

  it('should return 400 for invalid restaurant list query values', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .get('/api/restaurants')
      .query({ priceRange: 'expensive' })
      .set(authHeader(token));

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('priceRange must be one of: low, medium, high');
  });

  it('should return restaurant details by id', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant({ name: 'Detail Cafe' });

    const response = await request(app)
      .get(`/api/restaurants/${restaurant._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Detail Cafe');
    expect(response.body.data.location.geo.type).toBe('Point');
  });

  it('should return 404 for an invalid restaurant id', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .get('/api/restaurants/not-an-id')
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Restaurant not found');
  });

  it('should return menus for a restaurant with category filter', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant({ name: 'Menu Parent Cafe' });
    await createTestMenu(restaurant._id, { name: 'Spicy Noodles', category: 'spicy' });
    await createTestMenu(restaurant._id, { name: 'Green Tea', category: 'drink' });

    const response = await request(app)
      .get(`/api/restaurants/${restaurant._id}/menus`)
      .query({ category: 'spicy' })
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].name).toBe('Spicy Noodles');
    expect(response.body.data[0].category).toBe('spicy');
  });

  it('should create a restaurant', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .post('/api/restaurants')
      .set(authHeader(token))
      .send(buildRestaurantPayload({ name: 'Created Cafe' }));

    expect(response.status).toBe(201);
    expect(response.body.msg).toBe('Restaurant created successfully');
    expect(response.body.data.name).toBe('Created Cafe');
  });

  it('should return 409 when creating a duplicate restaurant name', async () => {
    const token = await createAdminToken();
    await createTestRestaurant({ name: 'Duplicate Cafe' });

    const response = await request(app)
      .post('/api/restaurants')
      .set(authHeader(token))
      .send(buildRestaurantPayload({ name: 'Duplicate Cafe' }));

    expect(response.status).toBe(409);
    expect(response.body.msg).toBe('Restaurant with this name already exists');
  });

  it('should return 400 when creating a restaurant with invalid location data', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .post('/api/restaurants')
      .set(authHeader(token))
      .send(
        buildRestaurantPayload({
          name: 'Invalid Location Cafe',
          location: {
            ...locationWithDistance(0.3),
            geo: {
              type: 'LineString',
              coordinates: [174.7633, -36.8485],
            },
          },
        })
      );

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('location.geo.type must be "Point"');
  });

  it('should update a restaurant', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant({ name: 'Original Cafe' });

    const response = await request(app)
      .put(`/api/restaurants/${restaurant._id}`)
      .set(authHeader(token))
      .send({
        name: 'Updated Cafe',
        priceRange: 'medium',
        isCampusVendor: false,
      });

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('Restaurant information updated successfully');
    expect(response.body.data.name).toBe('Updated Cafe');
    expect(response.body.data.priceRange).toBe('medium');
    expect(response.body.data.isCampusVendor).toBe(false);
  });

  it('should return 400 when updating an invalid restaurant id', async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .put('/api/restaurants/not-an-id')
      .set(authHeader(token))
      .send({ name: 'Updated Cafe' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Invalid restaurant ID format');
  });

  it('should delete a restaurant and its menus', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant({ name: 'Delete Cafe' });
    await createTestMenu(restaurant._id, { name: 'Delete Me' });

    const response = await request(app)
      .delete(`/api/restaurants/${restaurant._id}`)
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.msg).toBe('Restaurant and its menus deleted successfully');
    expect(await Restaurant.countDocuments({ _id: restaurant._id })).toBe(0);
    expect(await Menu.countDocuments({ restaurantId: restaurant._id })).toBe(0);
  });

  it('should return 404 when deleting a missing restaurant', async () => {
    const token = await createAdminToken();
    const missingRestaurantId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .delete(`/api/restaurants/${missingRestaurantId}`)
      .set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body.msg).toBe('Restaurant not found');
  });
});
