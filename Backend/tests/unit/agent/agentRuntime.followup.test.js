import { describe, expect, it } from 'vitest';
import { runForkcastAgent } from '../../../src/services/agent/core/agentRuntime.service.js';

describe('Forkcast agent runtime follow-up handling', () => {
  it('explains the previous first recommendation instead of making a new recommendation', async () => {
    const response = await runForkcastAgent({
      dataset: {},
      messages: [
        { role: 'user', content: 'Recommend me a cheap lunch near campus.' },
        {
          role: 'model',
          content: 'I would start with the first option below.',
          structuredContent: {
            recommendations: [
              {
                title: 'Chicken Katsu Don',
                price: 13.5,
                restaurantName: 'Campus Bento',
                reason: 'It stays within a cheap lunch budget and works as a main meal near campus.',
              },
            ],
          },
        },
        { role: 'user', content: 'Why the first one?' },
      ],
    });

    expect(response.recommendations).toEqual([]);
    expect(response.aiMeta.actionType).toBe('EXPLAIN_RECOMMENDATION');
    expect(response.reply_text).toMatch(/Chicken Katsu Don/i);
    expect(response.reply_text).toMatch(/cheap lunch budget/i);
  });

  it('explains an explicitly referenced recommendation from the user turn', async () => {
    const response = await runForkcastAgent({
      dataset: {},
      messages: [
        { role: 'user', content: 'Recommend me a cheap lunch near campus.' },
        { role: 'model', content: 'I would start with the first option below.' },
        {
          role: 'user',
          content: 'Why the first one?',
          referencedRecommendation: {
            title: 'Beef Rice Bowl',
            price: 12,
            restaurantName: 'Campus Kitchen',
            reason: 'It is a filling main meal and stays under the cheap lunch target.',
          },
        },
      ],
    });

    expect(response.recommendations).toEqual([]);
    expect(response.reply_text).toMatch(/Beef Rice Bowl/i);
    expect(response.reply_text).toMatch(/filling main meal/i);
  });

  it('does not return cards for why follow-ups even when previous card context is missing', async () => {
    const response = await runForkcastAgent({
      dataset: {
        availableMenuItems: [
          {
            id: 'm1',
            name: 'Spicy Bream Fish & Fillet Burger',
            price: 9.2,
            restaurantName: 'Campus Burger',
            normalizedCategory: 'burger',
            primaryDishType: 'burger',
            dishTypes: ['burger'],
            proteinTags: ['fish'],
            cuisineTags: [],
            distanceLabel: '5 min walk',
            score: 10,
          },
        ],
      },
      messages: [
        { role: 'user', content: 'Recommend me a cheap lunch near campus.' },
        { role: 'model', content: 'I would start with the first option below.' },
        { role: 'user', content: 'Why the first one?' },
      ],
      providerOverride: { hasCredentials: () => false },
    });

    expect(response.recommendations).toEqual([]);
    expect(response.reply_text).toMatch(/conditions in your previous request|based on these conditions/i);
    expect(response.reply_text).toMatch(/price|nearby|lunch|meal|campus/i);
  });
});
