import { describe, expect, it } from 'vitest';
import { runForkcastAgent } from '../../../src/services/agent/index.js';
import {
  createDuplicateMenuDataset,
  createEmptyDataset,
  createInvalidPriceDataset,
  createMissingMapDataset,
  createMissingRestaurantDataset,
  createTinyDataset,
} from '../../fixtures/datasetFactory.js';

const runTurn = async (dataset, content = 'salad under 15') => runForkcastAgent({
  dataset,
  messages: [{ role: 'user', content }],
  providerOverride: { hasCredentials: () => false },
});

const expectSafeResponse = (response) => {
  expect(response).toBeTruthy();
  expect(typeof response.reply_text).toBe('string');
  expect(Array.isArray(response.recommendations)).toBe(true);
};

describe('Dataset boundary integration', () => {
  it('returns a safe no-result response for an empty dataset', async () => {
    const response = await runTurn(createEmptyDataset());

    expectSafeResponse(response);
    expect(response.recommendations).toHaveLength(0);
    expect(`${response.reply_text} ${response.follow_up_question || ''}`).toMatch(/could not find|narrow|detail|data|match/i);
  });

  it('works with a tiny dataset containing one restaurant and one menu item', async () => {
    const response = await runTurn(createTinyDataset());

    expectSafeResponse(response);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].name).toMatch(/salad/i);
  });

  it('does not return duplicate recommendation cards for duplicated menu data', async () => {
    const response = await runTurn(createDuplicateMenuDataset(), 'chicken rice under 15');

    expectSafeResponse(response);
    const uniqueNames = new Set(response.recommendations.map((item) => `${item.name}|${item.restaurantName}|${item.price}`));
    expect(uniqueNames.size).toBe(response.recommendations.length);
  });

  it('does not crash when prices are null, strings, or negative values', async () => {
    const response = await runTurn(createInvalidPriceDataset(), 'drink under 8');

    expectSafeResponse(response);
    expect(response.recommendations.every((item) => item.price == null || Number(item.price) >= 0)).toBe(true);
  });

  it('uses safe restaurant fallbacks when the restaurant record is missing', async () => {
    const response = await runTurn(createMissingRestaurantDataset());

    expectSafeResponse(response);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].restaurantName).toBe('Unknown Restaurant');
  });

  it('keeps recommendations usable when map URLs are missing', async () => {
    const response = await runTurn(createMissingMapDataset());

    expectSafeResponse(response);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].map_url ?? null).toBeNull();
  });
});
