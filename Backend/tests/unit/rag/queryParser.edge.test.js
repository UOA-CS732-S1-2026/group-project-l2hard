import { describe, expect, it } from 'vitest';
import { parseConversationQuery } from '../../../src/services/rag/queryParser.service.js';

describe('Query parser edge cases', () => {
  it('extracts a clear request from long noisy text', () => {
    const query = parseConversationQuery({ latestMessage: `${'random words '.repeat(120)} salad under 15` });
    expect(query.budget).toBe(15);
    expect(query.requestedFoods).toContain('salad');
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
});
