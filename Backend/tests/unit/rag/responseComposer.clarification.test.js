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
});
