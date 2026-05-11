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
import Feedback from '../../src/models/Feedback.model.js';
import UserProfile from '../../src/models/UserProfile.model.js';
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb,
} from './helpers/memoryDb.js';
import { createTestMenu, createTestRestaurant, createTestUser } from './helpers/fixtures.js';
import { authHeader, createTokenForUser } from './helpers/auth.js';

describe('Feedback API', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('should accept anonymous general feedback', async () => {
    const response = await request(app)
      .post('/api/feedback')
      .send({
        type: 'general',
        rating: 5,
        message: 'The app helped me pick lunch quickly.',
        page: 'feedback',
      });

    expect(response.status).toBe(201);
    expect(response.body.msg).toBe('Feedback submitted successfully');
    expect(response.body.data.feedback.userId).toBeNull();
    expect(response.body.data.feedback.message).toBe('The app helped me pick lunch quickly.');
    expect(response.body.data.learning.saved).toBe(false);
    expect(await Feedback.countDocuments()).toBe(1);
  });

  it('should return 400 when message is missing', async () => {
    const response = await request(app)
      .post('/api/feedback')
      .send({ rating: 4 });

    expect(response.status).toBe(400);
    expect(response.body.msg).toBe('Feedback message is required');
  });

  it('should attach authenticated users and save recommendation learning signals', async () => {
    const user = await createTestUser();
    const token = createTokenForUser(user);
    const restaurant = await createTestRestaurant();
    const menu = await createTestMenu(restaurant._id, {
      name: 'Chicken Rice Bowl',
      category: 'rice',
      normalizedCategory: 'rice',
      primaryDishType: 'rice_bowl',
      dishTypes: ['rice_bowl'],
    });

    const response = await request(app)
      .post('/api/feedback')
      .set(authHeader(token))
      .send({
        type: 'recommendation',
        rating: 5,
        message: 'Good recommendation match: Chicken Rice Bowl',
        relatedMenuId: menu._id,
        page: 'chat',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.feedback.userId).toBe(String(user._id));
    expect(response.body.data.learning.saved).toBe(true);
    expect(response.body.data.learning.positive).toBe(true);

    const profile = await UserProfile.findOne({ userId: user._id }).lean();
    expect(profile.rankingSignals.helpfulCount).toBe(1);
    expect(profile.rankingSignals.positiveItems).toContain('chicken rice bowl');
    expect(profile.rankingSignals.positiveTerms).toEqual(
      expect.arrayContaining(['rice', 'rice bowl'])
    );
  });
});
