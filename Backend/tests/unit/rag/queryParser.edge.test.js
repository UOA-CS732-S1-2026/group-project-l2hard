import { describe, expect, it } from 'vitest';
import { parseConversationQuery } from '../../../src/services/rag/queryParser.service.js';

describe('Query parser edge cases', () => {
  it('extracts a clear request from long noisy text', () => {
    const query = parseConversationQuery({ latestMessage: `${'random words '.repeat(120)} salad under 15` });
    expect(query.budget).toBe(15);
    expect(query.requestedFoods).toContain('salad');
  });

  it('does not require budget when the user gives a useful food signal', () => {
    const query = parseConversationQuery({ latestMessage: 'I want salad' });
    expect(query.budget).toBeNull();
    expect(query.requestedFoods).toContain('salad');
    expect(query.shouldClarify).toBe(false);
  });

  it('supports mixed Chinese-English drink budget requests', () => {
    const query = parseConversationQuery({ latestMessage: '想要 something cheap drink under 8' });
    expect(query.budget).toBe(8);
    expect(query.intent).toBe('drink');
  });

  it('marks vague light food and drink wording as either clarification or provisional intent', () => {
    const query = parseConversationQuery({ latestMessage: 'something light but not too expensive and maybe drink?' });
    expect(['food', 'drink', 'combo', 'unknown']).toContain(query.intent);
    expect(query.raw).toContain('something light');
  });

  it('replaces the previous food slot when the user gives a new specific food', () => {
    const query = parseConversationQuery({
      latestMessage: 'sushi',
      messages: [
        { role: 'user', content: 'hamburger' },
        { role: 'model', content: 'I would start with a burger option.' },
        { role: 'user', content: 'sushi' },
      ],
    });

    expect(query.requestedFoods).toEqual(['sushi']);
    expect(query.requestedExactDishTerms).toEqual(['sushi']);
    expect(query.requestedFoods).not.toContain('burger');
    expect(query.requestedExactDishTerms).not.toContain('hamburger');
  });

  it('keeps sushi exact while adding Japanese-style fallback context', () => {
    const query = parseConversationQuery({ latestMessage: 'I want sushi, is anything open?' });

    expect(query.requestedExactDishTerms).toContain('sushi');
    expect(query.requestedFoods).toContain('sushi');
    expect(query.cuisines).toContain('japanese');
    expect(query.fallbackDishTerms).toEqual(expect.arrayContaining(['bento', 'ramen', 'gyoza', 'udon']));
    expect(query.openingHoursIntent).toBe(true);
  });

  it('excludes a rejected food and keeps the replacement food', () => {
    const query = parseConversationQuery({
      latestMessage: "i don't want burger want sushi",
      messages: [{ role: 'user', content: "i don't want burger want sushi" }],
    });

    expect(query.requestedFoods).toEqual(['sushi']);
    expect(query.requestedExactDishTerms).toEqual(['sushi']);
    expect(query.requestedDishTerms).toEqual(['sushi']);
    expect(query.excludedFoods).toContain('burger');
  });

  it('keeps previous food context when the user only changes recommendation count', () => {
    const query = parseConversationQuery({
      latestMessage: 'i only want 3 recommendation',
      messages: [
        { role: 'user', content: 'i dont want burger want sushi' },
        { role: 'model', content: 'I found Japanese-style options.' },
        { role: 'user', content: 'i only want 3 recommendation' },
      ],
    });

    expect(query.requestedFoods).toEqual(['sushi']);
    expect(query.requestedDishTerms).toEqual(['sushi']);
    expect(query.excludedFoods).toContain('burger');
    expect(query.desiredRecommendationCount).toBe(3);
    expect(query.budget).toBeNull();
  });

  it('uses the latest real request when changing recommendation count', () => {
    const query = parseConversationQuery({
      latestMessage: 'only 3 reccommendation',
      messages: [
        { role: 'user', content: 'i want tea' },
        { role: 'model', content: 'I found a tea option.' },
        { role: 'user', content: 'i want burger' },
        { role: 'model', content: 'I found burger options.' },
        { role: 'user', content: 'only 3 reccommendation' },
      ],
    });

    expect(query.intent).toBe('food');
    expect(query.requestedFoods).toEqual(['burger']);
    expect(query.requestedDrinks).toEqual([]);
    expect(query.isComboRequest).toBe(false);
    expect(query.desiredRecommendationCount).toBe(3);
  });

  it('can restore the recommendation count without reviving older context', () => {
    const query = parseConversationQuery({
      latestMessage: '5 recommendations',
      messages: [
        { role: 'user', content: 'i want tea' },
        { role: 'model', content: 'I found a tea option.' },
        { role: 'user', content: 'i want burger' },
        { role: 'model', content: 'I found burger options.' },
        { role: 'user', content: 'only 3 recommendation' },
        { role: 'model', content: 'Here are 3 burger options.' },
        { role: 'user', content: '5 recommendations' },
      ],
    });

    expect(query.intent).toBe('food');
    expect(query.requestedFoods).toEqual(['burger']);
    expect(query.requestedDrinks).toEqual([]);
    expect(query.isComboRequest).toBe(false);
    expect(query.desiredRecommendationCount).toBe(5);
  });

  it('treats a standalone new drink as a new request instead of a combo with previous food', () => {
    const query = parseConversationQuery({
      latestMessage: 'i want tea',
      messages: [
        { role: 'user', content: 'i want sushi' },
        { role: 'model', content: 'I found a Japanese-style option.' },
        { role: 'user', content: 'i want tea' },
      ],
    });

    expect(query.intent).toBe('drink');
    expect(query.requestedFoods).toEqual([]);
    expect(query.requestedDrinks).toEqual(['tea']);
    expect(query.isComboRequest).toBe(false);
    expect(query.shouldClarify).toBe(false);
  });

  it('recognizes cola as a soda drink request', () => {
    const query = parseConversationQuery({ latestMessage: 'cola' });

    expect(query.intent).toBe('drink');
    expect(query.requestedDrinks).toEqual(['soda']);
    expect(query.shouldClarify).toBe(false);
  });

  it('treats an explicit combo request as a recommendation request without forcing a drink', () => {
    const query = parseConversationQuery({
      latestMessage: 'burger noodles rice combo',
      messages: [{ role: 'user', content: 'burger noodles rice combo' }],
    });

    expect(query.intent).toBe('combo');
    expect(query.isComboRequest).toBe(true);
    expect(query.requestedFoods).toEqual(expect.arrayContaining(['burger', 'noodles', 'rice']));
    expect(query.requestedDrinks).toEqual([]);
    expect(query.needsDrinkTypeForCombo).toBe(false);
    expect(query.shouldClarify).toBe(false);
  });

  it('recommends for a bare combo request instead of asking for food or drink type', () => {
    const query = parseConversationQuery({
      latestMessage: 'combo',
      messages: [{ role: 'user', content: 'combo' }],
    });

    expect(query.intent).toBe('combo');
    expect(query.isComboRequest).toBe(true);
    expect(query.shouldRecommend).toBe(true);
    expect(query.shouldClarify).toBe(false);
  });
});
