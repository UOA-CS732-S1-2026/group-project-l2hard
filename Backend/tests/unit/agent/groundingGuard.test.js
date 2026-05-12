import { describe, expect, it } from 'vitest';
import { runResponseGroundingGuard } from '../../../src/services/agent/evaluation/responseGroundingGuard.service.js';

describe('response grounding guard', () => {
  it('passes grounded recommendations', () => {
    const result = runResponseGroundingGuard({
      response: { recommendations: [{ menu_id: '1', price: 8, restaurantName: 'Cafe A' }] },
      candidates: [{ id: '1', price: 8, restaurantName: 'Cafe A' }],
    });

    expect(result.passed).toBe(true);
  });

  it('flags recommendations not found in retrieved candidates', () => {
    const result = runResponseGroundingGuard({
      response: { recommendations: [{ menu_id: 'missing' }] },
      candidates: [{ id: '1', price: 8, restaurantName: 'Cafe A' }],
    });

    expect(result.passed).toBe(false);
  });

  it('flags unsupported health or popularity claims in generated text', () => {
    const result = runResponseGroundingGuard({
      response: {
        reply_text: 'This is the most popular pick.',
        recommendations: [{ menu_id: '1', price: 8, restaurantName: 'Cafe A', reason: 'It is healthy and fits your budget.' }],
      },
      candidates: [{ id: '1', price: 8, restaurantName: 'Cafe A' }],
    });

    expect(result.passed).toBe(false);
    expect(result.issues.join(' ')).toMatch(/unsupported health claim/i);
    expect(result.issues.join(' ')).toMatch(/unsupported popularity claim/i);
  });

  it('returns a corrected response for mismatched or unsupported recommendation content', () => {
    const result = runResponseGroundingGuard({
      response: {
        reply_text: 'This is the most popular pick.',
        recommendations: [
          { menu_id: '1', price: 9, restaurantName: 'Wrong Cafe', reason: 'It is healthy and best value.' },
        ],
      },
      candidates: [{ id: '1', price: 8, restaurantName: 'Cafe A' }],
    });

    expect(result.passed).toBe(false);
    expect(result.corrected).toBe(true);
    expect(result.correctedResponse.recommendations[0].price).toBe(8);
    expect(result.correctedResponse.recommendations[0].restaurantName).toBe('Cafe A');
    expect(result.correctedResponse.reply_text).not.toMatch(/most popular/i);
    expect(result.correctedResponse.recommendations[0].reason).not.toMatch(/healthy|best value/i);
  });

  it('keeps grounded combo recommendations built from retrieved combo items', () => {
    const result = runResponseGroundingGuard({
      response: {
        reply_text: 'I found a pairing.',
        recommendations: [
          {
            menu_id: 'combo:food-1:drink-1',
            recommendationType: 'combo',
            price: 16.5,
            restaurantName: 'Rice Place + Tea Place',
            reason: 'Rice with tea together.',
          },
        ],
      },
      comboCandidate: {
        items: [
          { id: 'food-1', price: 10, restaurantName: 'Rice Place' },
          { id: 'drink-1', price: 6.5, restaurantName: 'Tea Place' },
        ],
      },
    });

    expect(result.passed).toBe(true);
    expect(result.correctedResponse.recommendations).toHaveLength(1);
  });
});
