import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { retrieveCandidates } from '../../src/services/rag/retriever.service.js';

let dataset;

describe('Phase 4 - retrieval integration with real MongoDB', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  it('ranks salad above unrelated cheap items for a salad query', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'salad under 15',
      messages: [{ role: 'user', content: 'salad under 15' }],
      debug: true,
    });

    expect(result.topMenuCandidates[0].name.toLowerCase()).toContain('salad');
    expect(result.topMenuCandidates.some((item) => item.name === 'French Fries')).toBe(false);
  });

  it('prefers drinks over food for a cheap drink query', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'cheap drink under 8',
      messages: [{ role: 'user', content: 'cheap drink under 8' }],
      debug: true,
    });

    expect(result.topMenuCandidates.length).toBeGreaterThan(0);
    expect(result.topMenuCandidates[0].supportsDrinkIntent).toBe(true);
    expect(result.topMenuCandidates[0].supportsFoodIntent).toBe(false);
  });

  it('builds a combo candidate when both food and drink are requested', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'salad and lemon tea under 20',
      messages: [{ role: 'user', content: 'salad and lemon tea under 20' }],
      debug: true,
    });

    expect(result.comboCandidate).not.toBeNull();
    expect(result.comboCandidate.food.name.toLowerCase()).toContain('salad');
    expect(result.comboCandidate.drink.name.toLowerCase()).toContain('tea');
    expect(result.comboCandidate.total).toBeLessThanOrEqual(20);
  });

  it('falls back to a close beef option when steak is over budget', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'steak under 13',
      messages: [{ role: 'user', content: 'steak under 13' }],
      debug: true,
    });

    expect(result.topMenuCandidates.length).toBeGreaterThan(0);
    expect(result.debug.activeConstraintMode).toBe('relaxed_requested_term');
    expect(result.topMenuCandidates[0].name.toLowerCase()).toMatch(/beef|baoger|burger/);
  });
});
