import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { retrieveCandidates } from '../../src/services/rag/retriever.service.js';

let dataset;

describe('Phase 3 - query understanding integration', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  it('parses a clear food + budget request into recommendation mode', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'I want salad under 15',
      messages: [{ role: 'user', content: 'I want salad under 15' }],
      debug: true,
    });

    expect(result.query.intent).toBe('food');
    expect(result.query.budget).toBe(15);
    expect(result.query.shouldClarify).toBe(false);
    expect(result.query.requestedFoods).toContain('salad');
    expect(result.topMenuCandidates.length).toBeGreaterThan(0);
  });

  it('parses a clear food request without budget into recommendation mode', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'I want salad',
      messages: [{ role: 'user', content: 'I want salad' }],
      debug: true,
    });

    expect(result.query.intent).toBe('food');
    expect(result.query.budget).toBeNull();
    expect(result.query.shouldClarify).toBe(false);
    expect(result.query.requestedFoods).toContain('salad');
    expect(result.topMenuCandidates.length).toBeGreaterThan(0);
  });

  it('keeps earlier food context when the user adds drink + budget later', async () => {
    const messages = [
      { role: 'user', content: 'I want salad' },
      { role: 'assistant', content: 'I would start with a salad option.' },
      { role: 'user', content: '20 with drink' },
    ];

    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: '20 with drink',
      messages,
      debug: true,
    });

    expect(result.query.requestedFoods).toContain('salad');
    expect(result.query.budget).toBe(20);
    expect(result.query.isComboRequest).toBe(true);
    expect(result.query.shouldClarify).toBe(true);
    expect(result.query.clarificationMode).toBe('missing_drink_type');
  });

  it('keeps earlier food context and gives provisional food when the user adds a generic drink without budget', async () => {
    const messages = [
      { role: 'user', content: 'I want salad' },
      { role: 'assistant', content: 'I would start with a salad option.' },
      { role: 'user', content: 'with drink' },
    ];

    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'with drink',
      messages,
      debug: true,
    });

    expect(result.query.requestedFoods).toContain('salad');
    expect(result.query.budget).toBeNull();
    expect(result.query.isComboRequest).toBe(true);
    expect(result.query.shouldClarify).toBe(true);
    expect(result.query.clarificationMode).toBe('missing_drink_type');
    expect(result.topMenuCandidates.length).toBeGreaterThan(0);
  });

  it('uses a profile budget as a soft ranking signal rather than a hard filter', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'I want steak',
      messages: [{ role: 'user', content: 'I want steak' }],
      preferenceProfile: { defaultBudget: 1 },
      debug: true,
    });

    expect(result.query.budget).toBe(1);
    expect(result.query.budgetMentioned).toBe(false);
    expect(result.query.budgetSource).toBe('profile');
    expect(result.query.shouldClarify).toBe(false);
    expect(result.topMenuCandidates.length).toBeGreaterThan(0);
  });

  it('overwrites the earlier drink when the user corrects it', async () => {
    const messages = [
      { role: 'user', content: 'I want salad and bubble tea under 20' },
      { role: 'assistant', content: 'I found a combo that could work.' },
      { role: 'user', content: 'No, not bubble tea, lemon tea' },
    ];

    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'No, not bubble tea, lemon tea',
      messages,
      debug: true,
    });

    expect(result.query.requestedFoods).toContain('salad');
    expect(result.query.requestedDrinks.join(' ')).toMatch(/tea/);
    expect(result.query.requestedDrinks.join(' ')).not.toMatch(/bubble/);
    expect(result.query.shouldClarify).toBe(false);
  });

  it('stays in clarification mode for vague greetings', async () => {
    const result = await retrieveCandidates({
      dataset,
      latestUserMessage: 'hi',
      messages: [{ role: 'user', content: 'hi' }],
      debug: true,
    });

    expect(result.query.shouldClarify).toBe(true);
    expect(result.query.clarificationMode).toBe('greeting');
    expect(result.topMenuCandidates).toEqual([]);
  });
});
