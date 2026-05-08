import { describe, expect, it } from 'vitest';
import { parseConversationQuery } from '../../../src/services/rag/queryParser.service.js';
import { composeStructuredResponse } from '../../../src/services/rag/responseComposer.service.js';

describe('Response composer clarification turns', () => {
  it('asks a clear food/drink/both question for vague requests', () => {
    const query = parseConversationQuery({
      latestMessage: 'I want something good.',
      messages: [{ role: 'user', content: 'I want something good.' }],
    });

    const response = composeStructuredResponse({
      query,
      topMenuCandidates: [],
      llmOutput: null,
    });

    expect(response.recommendations).toEqual([]);
    expect(response.reply_text).not.toMatch(/^sure\.?$/i);
    expect(response.follow_up_question).toMatch(/food, a drink, or both/i);
  });

  it('gives a decision plus a narrowing question for specific but underconstrained requests', () => {
    const query = parseConversationQuery({
      latestMessage: 'I want salad',
      messages: [{ role: 'user', content: 'I want salad' }],
      dataset: { availableMenuItems: [] },
    });

    const response = composeStructuredResponse({
      query,
      topMenuCandidates: [
        {
          id: '1',
          name: 'Green Salad',
          price: 8,
          restaurantName: 'Campus Greens',
          normalizedCategory: 'salad',
          primaryDishType: 'salad',
          dishTypes: ['salad'],
          proteinTags: [],
          cuisineTags: [],
        },
      ],
      llmOutput: {
        reply_text: 'I would start with this salad.',
        recommendations: [{ menu_id: '1', reason: 'It matches your salad request directly.' }],
      },
    });

    expect(response.recommendations).toHaveLength(1);
    expect(response.follow_up_question).toMatch(/budget, closer location, or a lighter option/i);
  });
});
