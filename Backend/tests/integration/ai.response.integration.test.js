import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { getStructuredChatReply } from '../../src/services/forkcast-ai.service.js';

let dataset;
const realAiEnabled = Boolean(process.env.DEEPSEEK_API_KEY && process.env.VITEST_REAL_AI === 'true');
const maybeIt = realAiEnabled ? it : it.skip;

describe('Phase 7 - end-to-end AI response integration with DeepSeek', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  maybeIt('returns a grounded response for a normal food request', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad under 15' }],
    });

    expect(response.reply_text).toBeTruthy();
    expect(response.reply_text.toLowerCase()).not.toMatch(/^got it[.!]?$/);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].reason.length).toBeGreaterThan(20);
  });

  maybeIt('returns a combo-style response when food and drink are both requested', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'salad and lemon tea under 20' }],
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].recommendationType).toBe('combo');
    expect(response.recommendations[0].reason.toLowerCase()).toMatch(/combo|tea|budget|salad/);
  });

  maybeIt('keeps clarification turns deterministic and recommendation-free', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'hi' }],
    });

    expect(response.recommendations).toEqual([]);
    expect(response.follow_up_question).toBeTruthy();
  });

  maybeIt('keeps the output above the quality floor even when the model wording is brief', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'cheap drink under 8' }],
    });

    expect(response.reply_text.length).toBeGreaterThan(12);
    expect(response.recommendations[0].reason.toLowerCase()).not.toBe('budget-friendly');
  });
});
