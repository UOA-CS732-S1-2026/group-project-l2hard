import { describe, expect, it } from 'vitest';
import { runForkcastAgent } from '../../../src/services/agent/index.js';
import { createValidSmallDataset } from '../../fixtures/datasetFactory.js';

const runTurn = async (content) => runForkcastAgent({
  dataset: createValidSmallDataset(),
  messages: [{ role: 'user', content }],
  providerOverride: { hasCredentials: () => false },
});

const expectSafeResponse = (response) => {
  expect(response).toBeTruthy();
  expect(typeof response.reply_text).toBe('string');
  expect(Array.isArray(response.recommendations)).toBe(true);
  expect(response.aiMeta).toBeTruthy();
};

describe('AI edge case integration', () => {
  it('handles long noisy input and still extracts the useful food request', async () => {
    const noisyText = `${'I am not sure what to eat. '.repeat(80)} Actually salad under 15 please.`;
    const response = await runTurn(noisyText);

    expectSafeResponse(response);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations.some((item) => /salad/i.test(item.name || item.title || ''))).toBe(true);
  });

  it('handles common spelling mistakes without crashing', async () => {
    const response = await runTurn('i want chiken rice under 15');

    expectSafeResponse(response);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations.some((item) => /chicken|rice/i.test(`${item.name || ''} ${item.reason || ''}`))).toBe(true);
  });

  it('handles mixed Chinese-English budget and drink requests', async () => {
    const response = await runTurn('想要 something cheap drink under 8');

    expectSafeResponse(response);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations.every((item) => Number(item.price) <= 8)).toBe(true);
    expect(response.recommendations.some((item) => /tea|drink|bubble/i.test(item.name || ''))).toBe(true);
  });

  it('handles vague natural wording by clarifying or giving safe light options', async () => {
    const response = await runTurn('something light but not too expensive and maybe drink?');

    expectSafeResponse(response);
    expect(response.reply_text || response.follow_up_question).toMatch(/light|budget|drink|food|option|what/i);
    expect(response.recommendations.length).toBeGreaterThanOrEqual(0);
  });
});
