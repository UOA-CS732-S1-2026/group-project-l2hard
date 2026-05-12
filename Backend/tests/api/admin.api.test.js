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
import Feedback from '../../src/models/Feedback.model.js';
import Menu from '../../src/models/Menu.model.js';
import Restaurant from '../../src/models/Restaurant.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import {
  buildMenuPayload,
  buildRestaurantPayload,
  createTestMenu,
  createTestRestaurant,
  createTestUser,
} from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

const createAdminToken = async () => {
  const admin = await createTestUser({
    username: 'adminapiuser',
    email: 'adminapi@example.com',
    role: 'admin',
  });

  return createTokenForUser(admin);
};

const createUserToken = async () => {
  const user = await createTestUser({
    username: 'regularapiuser',
    email: 'regularapi@example.com',
    role: 'user',
  });

  return createTokenForUser(user);
};

describe('Admin API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should require authentication and admin role', async () => {
    const noTokenResponse = await request(app).get('/api/admin/dashboard');
    expect(noTokenResponse.status).toBe(401);
    expect(noTokenResponse.body.msg).toBe('Missing or invalid authorization header');

    const userToken = await createUserToken();
    const userResponse = await request(app)
      .get('/api/admin/dashboard')
      .set(authHeader(userToken));

    expect(userResponse.status).toBe(403);
    expect(userResponse.body.msg).toBe('Forbidden: admin access required');
  });

  it('should return dashboard counts and summaries', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id, {
      name: 'Unavailable Rice',
      category: 'rice',
      normalizedCategory: 'rice',
      isAvailable: false,
    });
    await Feedback.create({ message: 'Needs review', rating: 3, status: 'new' });

    const response = await request(app)
      .get('/api/admin/dashboard')
      .set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.restaurantCount).toBe(1);
    expect(response.body.data.menuCount).toBe(1);
    expect(response.body.data.feedbackCount).toBe(1);
    expect(response.body.data.newFeedbackCount).toBe(1);
    expect(response.body.data.unavailableMenuCount).toBe(1);
    expect(response.body.data.feedbackStatusCounts.new).toBe(1);
    expect(response.body.data.topMenuGroups[0]).toMatchObject({ label: 'rice', count: 1 });
  });

  it('should create, list, update, and disable restaurants through admin routes', async () => {
    const token = await createAdminToken();

    const createResponse = await request(app)
      .post('/api/admin/restaurants')
      .set(authHeader(token))
      .send(buildRestaurantPayload({ name: 'Admin Created Cafe' }));

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.msg).toBe('Restaurant created successfully');
    expect(createResponse.body.data.name).toBe('Admin Created Cafe');

    const restaurantId = createResponse.body.data._id;
    const listResponse = await request(app)
      .get('/api/admin/restaurants')
      .set(authHeader(token));

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].menuCount).toBe(0);

    const updateResponse = await request(app)
      .put(`/api/admin/restaurants/${restaurantId}`)
      .set(authHeader(token))
      .send(buildRestaurantPayload({ name: 'Admin Updated Cafe', priceRange: 'medium' }));

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.name).toBe('Admin Updated Cafe');
    expect(updateResponse.body.data.priceRange).toBe('medium');

    const disableResponse = await request(app)
      .delete(`/api/admin/restaurants/${restaurantId}`)
      .set(authHeader(token));

    expect(disableResponse.status).toBe(200);
    expect(disableResponse.body.data.isAvailable).toBe(false);
  });

  it('should create, list, update, and disable menus through admin routes', async () => {
    const token = await createAdminToken();
    const restaurant = await createTestRestaurant({ name: 'Admin Menu Parent' });

    const createResponse = await request(app)
      .post('/api/admin/menus')
      .set(authHeader(token))
      .send(buildMenuPayload(restaurant._id, { name: 'Admin Created Menu' }));

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.msg).toBe('Menu created successfully');
    expect(createResponse.body.data.name).toBe('Admin Created Menu');
    expect(createResponse.body.data.restaurantId.name).toBe('Admin Menu Parent');

    const menuId = createResponse.body.data._id;
    const listResponse = await request(app)
      .get('/api/admin/menus')
      .set(authHeader(token));

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].restaurantId.name).toBe('Admin Menu Parent');

    const updateResponse = await request(app)
      .put(`/api/admin/menus/${menuId}`)
      .set(authHeader(token))
      .send(buildMenuPayload(restaurant._id, { name: 'Admin Updated Menu', price: 18 }));

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.name).toBe('Admin Updated Menu');
    expect(updateResponse.body.data.price).toBe(18);

    const disableResponse = await request(app)
      .delete(`/api/admin/menus/${menuId}`)
      .set(authHeader(token));

    expect(disableResponse.status).toBe(200);
    expect(disableResponse.body.data.isAvailable).toBe(false);
  });

  it('should validate restaurantId when creating admin menus', async () => {
    const token = await createAdminToken();

    const badFormatResponse = await request(app)
      .post('/api/admin/menus')
      .set(authHeader(token))
      .send(buildMenuPayload('bad-id'));

    expect(badFormatResponse.status).toBe(400);
    expect(badFormatResponse.body.msg).toBe('Invalid restaurantId format');

    const missingRestaurantId = new mongoose.Types.ObjectId();
    const missingResponse = await request(app)
      .post('/api/admin/menus')
      .set(authHeader(token))
      .send(buildMenuPayload(missingRestaurantId));

    expect(missingResponse.status).toBe(404);
    expect(missingResponse.body.msg).toBe('Restaurant not found');
  });

  it('should list and update feedback status through admin routes', async () => {
    const token = await createAdminToken();
    const user = await createTestUser({
      username: 'feedbackowner',
      email: 'feedbackowner@example.com',
    });
    const feedback = await Feedback.create({
      userId: user._id,
      message: 'Please improve recommendations',
      rating: 2,
      status: 'new',
    });

    const listResponse = await request(app)
      .get('/api/admin/feedback')
      .query({ status: 'new' })
      .set(authHeader(token));

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].userId.email).toBe('feedbackowner@example.com');

    const updateResponse = await request(app)
      .patch(`/api/admin/feedback/${feedback._id}/status`)
      .set(authHeader(token))
      .send({ status: 'reviewed', adminNote: 'Triaged by admin' });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.msg).toBe('Feedback updated successfully');
    expect(updateResponse.body.data.status).toBe('reviewed');
    expect(updateResponse.body.data.adminNote).toBe('Triaged by admin');
  });

  it('should reject invalid admin feedback status transitions', async () => {
    const token = await createAdminToken();
    const feedback = await Feedback.create({ message: 'Status test', rating: 4 });

    const response = await request(app)
      .patch(`/api/admin/feedback/${feedback._id}/status`)
      .set(authHeader(token))
      .send({ status: 'new' });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Invalid feedback status');
  });
});
