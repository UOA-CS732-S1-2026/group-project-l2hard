import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { getStructuredChatReply } from '../../src/services/forkcast-ai.service.js';
import { DeepSeekProvider } from '../../src/services/ai/deepseekProvider.js';

let dataset;

const recommendationText = (item = {}) =>
  [item.title, item.name, item.reason].filter(Boolean).join(' ').toLowerCase();

describe('Phase 8 - resilience integration', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  it('falls back cleanly when no API key is available', async () => {
    const noKeyProvider = new DeepSeekProvider({ apiKey: '' });
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad under 15' }],
      providerOverride: noKeyProvider,
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.reply_text).toBeTruthy();
  });

  it('keeps deterministic fallback responses in the requested food family', async () => {
    const noKeyProvider = new DeepSeekProvider({ apiKey: '' });
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want cheeseburger' }],
      providerOverride: noKeyProvider,
    });

    expect(response.reply_text.toLowerCase()).toContain('exact cheeseburger');
    expect(response.reply_text.toLowerCase()).toContain('burger');
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations.every((item) => recommendationText(item).includes('burger'))).toBe(true);
  });

  it('falls back cleanly when the provider throws', async () => {
    const throwingProvider = {
      hasCredentials: () => true,
      chatCompletion: async () => {
        throw new Error('Forced provider failure');
      },
      generateTitle: async () => 'Fallback Title',
    };

    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'cheap drink under 8' }],
      providerOverride: throwingProvider,
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].reason).toBeTruthy();
  });
});
