import { describe, expect, it } from 'vitest';
import { buildAgentContextFromRequest } from '../../../src/services/agent/core/agentContext.builder.js';

describe('agent context builder', () => {
  it('does not trust client-supplied userId for chat memory ownership', () => {
    const context = buildAgentContextFromRequest({
      req: {
        body: {
          messages: [{ role: 'user', content: 'salad under 15' }],
          userId: '64b7f86c8b0f4baf0a7d7b11',
        },
        query: {},
      },
      dataset: {},
    });

    expect(context.userId).toBeNull();
  });

  it('uses authenticated user identity when present', () => {
    const context = buildAgentContextFromRequest({
      req: {
        user: { _id: '64b7f86c8b0f4baf0a7d7b22' },
        body: {
          messages: [{ role: 'user', content: 'salad under 15' }],
          userId: '64b7f86c8b0f4baf0a7d7b11',
        },
        query: {},
      },
      dataset: {},
    });

    expect(context.userId).toBe('64b7f86c8b0f4baf0a7d7b22');
  });

  it('captures request time and client timezone for time-sensitive chat logic', () => {
    const context = buildAgentContextFromRequest({
      req: {
        body: {
          messages: [{ role: 'user', content: 'which shops are closed now' }],
          requestedAt: '2026-05-11T10:30:00.000Z',
          clientTimezone: 'Pacific/Auckland',
        },
        query: {},
      },
      dataset: {},
    });

    expect(context.now.toISOString()).toBe('2026-05-11T10:30:00.000Z');
    expect(context.timezone).toBe('Pacific/Auckland');
  });
});
