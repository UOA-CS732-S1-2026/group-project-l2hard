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
});
