import { describe, expect, it } from 'vitest';
import { polishAgentResponse } from '../../../src/services/agent/responseWording.service.js';
import { runForkcastAgent } from '../../../src/services/agent/core/agentRuntime.service.js';

const buildProvider = (json, calls = []) => ({
  hasCredentials: () => true,
  chatCompletion: async (input) => {
    calls.push(input);
    return { json };
  },
});

describe('agent response wording', () => {
  it('lets the provider rewrite user-facing text without changing recommendation cards', async () => {
    const response = {
      reply_text: 'I would start with the first option below. It is the best match from the current menu data.',
      recommendations: [
        {
          menu_id: 'menu-1',
          title: 'Chicken Katsu Don',
          price: 13.5,
          restaurantName: 'Campus Bento',
        },
      ],
      follow_up_question: null,
    };
    const calls = [];

    const result = await polishAgentResponse({
      messages: [{ role: 'user', content: 'I need a quick lunch' }],
      response,
      plan: { actionType: 'RECOMMEND_FOOD', query: { raw: 'I need a quick lunch' } },
      providerOverride: buildProvider({
        reply_text: 'For a quick lunch, I would start with Chicken Katsu Don.',
        follow_up_question: null,
      }, calls),
    });

    expect(result.providerUsed).toBe(true);
    expect(result.response.reply_text).toBe('For a quick lunch, I would start with Chicken Katsu Don.');
    expect(result.response.recommendations).toEqual(response.recommendations);
    expect(calls[0].systemPrompt).toMatch(/Only rewrite "reply_text"/);
  });

  it('polishes deterministic acknowledgement turns when a provider is available', async () => {
    const response = await runForkcastAgent({
      dataset: {},
      messages: [{ role: 'user', content: 'thanks' }],
      providerOverride: buildProvider({
        reply_text: 'Anytime. I can help again when you want another food or drink idea.',
        follow_up_question: null,
      }),
    });

    expect(response.reply_text).toBe('Anytime. I can help again when you want another food or drink idea.');
    expect(response.recommendations).toEqual([]);
    expect(response.aiMeta.providerUsed).toBe('deepseek');
  });

  it('keeps deterministic text when no provider credentials are available', async () => {
    const result = await polishAgentResponse({
      messages: [{ role: 'user', content: 'thanks' }],
      response: {
        reply_text: 'You are welcome. Happy to help when you want another food or drink idea.',
        recommendations: [],
        follow_up_question: null,
      },
      providerOverride: { hasCredentials: () => false },
    });

    expect(result.providerUsed).toBe(false);
    expect(result.response.reply_text).toMatch(/You are welcome/);
  });
});
