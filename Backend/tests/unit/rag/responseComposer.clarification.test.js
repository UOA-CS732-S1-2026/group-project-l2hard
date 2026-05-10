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

  it('does not present non-ramen items as a ramen fallback', () => {
    const query = parseConversationQuery({
      latestMessage: 'I want ramen around $15',
      messages: [{ role: 'user', content: 'I want ramen around $15' }],
    });

    const response = composeStructuredResponse({
      query,
      topMenuCandidates: [
        {
          id: '1',
          name: 'Small Teriyaki Pork on Rice',
          price: 7,
          restaurantName: 'Go Ramen',
          normalizedCategory: 'rice',
          primaryDishType: 'rice',
          dishTypes: ['rice'],
          proteinTags: ['pork'],
          cuisineTags: ['japanese'],
        },
      ],
      llmOutput: null,
    });

    expect(response.recommendations).toEqual([]);
    expect(response.reply_text).toMatch(/could not find.*ramen/i);
    expect(response.follow_up_question).toMatch(/closest similar/i);
  });

  it('uses opening-aware no-match text for specific food requests', () => {
    const query = parseConversationQuery({
      latestMessage: 'I want sushi, is anything open?',
      messages: [{ role: 'user', content: 'I want sushi, is anything open?' }],
    });

    const response = composeStructuredResponse({
      query,
      topMenuCandidates: [],
      llmOutput: null,
    });

    expect(response.recommendations).toEqual([]);
    expect(response.reply_text).toMatch(/safely open sushi option/i);
    expect(response.follow_up_question).toMatch(/similar open option/i);
  });

  it('does not imply Japanese-style fallback options are sushi', () => {
    const query = parseConversationQuery({
      latestMessage: 'I want sushi, is anything open?',
      messages: [{ role: 'user', content: 'I want sushi, is anything open?' }],
    });

    const response = composeStructuredResponse({
      query,
      topMenuCandidates: [
        {
          id: 'j1',
          name: 'Chicken Katsu Bento',
          price: 14,
          restaurantName: 'Koiya',
          normalizedCategory: 'bento',
          primaryDishType: 'bento',
          dishTypes: ['bento'],
          proteinTags: ['chicken'],
          cuisineTags: ['japanese'],
          isOpenOnArrival: true,
        },
      ],
      llmOutput: null,
    });

    expect(response.recommendations).toHaveLength(1);
    expect(response.reply_text).toMatch(/safely open sushi option/i);
    expect(response.reply_text).toMatch(/Japanese-style/i);
  });
});
