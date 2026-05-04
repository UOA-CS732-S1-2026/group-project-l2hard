import { describe, expect, it } from 'vitest';
import { buildQuickDecisionPrompt } from '../../../features/home/utils/categoryPromptBuilder.js';

describe('buildQuickDecisionPrompt', () => {
  it('uses explicit prompt when provided', () => {
    expect(buildQuickDecisionPrompt({ prompt: 'I want ramen' })).toBe('I want ramen');
  });

  it('builds a budget and distance aware chat prompt', () => {
    expect(
      buildQuickDecisionPrompt({ category: 'ramen', budget: 20, distanceLabel: 'Within 10 min' })
    ).toBe('I have $20 and want ramen. Please recommend something within 10 min.');
  });
});
