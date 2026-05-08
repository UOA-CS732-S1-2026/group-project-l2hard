import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { getStructuredChatReply } from '../../src/services/forkcast-ai.service.js';
import { getDeepSeekProvider } from '../../src/services/ai/deepseekProvider.js';

let dataset;

const blankProvider = {
  hasCredentials: () => false,
  chatCompletion: async () => {
    throw new Error('blank provider should not be called');
  },
  generateTitle: async () => 'Test Title',
};

describe('Phase 5 - conversation behavior integration', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  it('recommends from food intent even when budget is not provided', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad' }],
      providerOverride: blankProvider,
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.follow_up_question).toBeNull();
  });

  it('recommends directly when the user already gave enough detail', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad under 15' }],
      providerOverride: blankProvider,
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.follow_up_question).toBeNull();
  });

  it('does not forget earlier context in a progressive refinement turn', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [
        { role: 'user', content: 'I want salad' },
        { role: 'assistant', content: 'I would start with a salad option.' },
        { role: 'user', content: 'with drink' },
      ],
      providerOverride: blankProvider,
    });

    expect(response.follow_up_question).toMatch(/drink/i);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.reply_text.toLowerCase()).toContain('salad');
  });

  it('skips DeepSeek on clarification-only turns', async () => {
    const provider = getDeepSeekProvider();
    const spy = vi.spyOn(provider, 'chatCompletion');

    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'hi' }],
    });

    expect(spy).not.toHaveBeenCalled();
    expect(response.follow_up_question).toBeTruthy();
    spy.mockRestore();
  });
});
