import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { getStructuredChatReply } from '../../src/services/forkcast-ai.service.js';
import { findRecommendationMenus, hasUnsupportedClaim } from './helpers/assertions.js';

let dataset;

const realAiEnabled = Boolean(process.env.DEEPSEEK_API_KEY && process.env.VITEST_REAL_AI === 'true');

describe('Phase 6 - data accuracy integration', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  const maybeIt = realAiEnabled ? it : it.skip;

  maybeIt('returns recommendation ids that map back to real Mongo menu items', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad under 15' }],
    });

    const matchedMenus = findRecommendationMenus(response, dataset);
    expect(matchedMenus.length).toBeGreaterThan(0);
    expect(response.recommendations.every((item) => typeof item.menu_id === 'string' && item.menu_id)).toBe(true);
  });

  maybeIt('keeps the returned price aligned with the seeded Mongo record', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'cheap drink under 8' }],
    });

    const matchedMenus = findRecommendationMenus(response, dataset);
    expect(matchedMenus.length).toBeGreaterThan(0);
    expect(response.recommendations[0].price).toBe(Number(matchedMenus[0].price));
  });

  maybeIt('keeps combo totals consistent with the two Mongo menu prices', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'salad and lemon tea under 20' }],
    });

    expect(response.recommendations[0].recommendationType).toBe('combo');
    const [food, drink] = response.recommendations[0].items;
    const expectedTotal = Number((Number(food.price) + Number(drink.price)).toFixed(2));
    expect(response.recommendations[0].price_breakdown.totalPrice).toBe(expectedTotal);
  });

  maybeIt('does not invent unsupported claims in recommendation reasons', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad under 15' }],
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations.some((item) => hasUnsupportedClaim(item.reason))).toBe(false);
  });
});
