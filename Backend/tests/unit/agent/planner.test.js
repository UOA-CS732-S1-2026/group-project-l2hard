import { describe, expect, it } from 'vitest';
import { createPlan } from '../../../src/services/agent/planning/planner.service.js';
import { ACTION_TYPES } from '../../../src/services/agent/actions/actionTypes.js';

describe('Forkcast agent planner', () => {
  it('selects combo action for food and drink budget requests', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'Can I get salad and lemon tea under $20?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.RECOMMEND_COMBO);
    expect(plan.toolsRequired).toContain('COMBO_BUILDER');
  });

  it('selects food recommendation when a food request has no budget', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'I want salad' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.RECOMMEND_FOOD);
    expect(plan.shouldClarify).toBe(false);
  });

  it('selects dataset count action for count questions', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'How many restaurants do you have?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.ANSWER_DATASET_COUNT);
  });

  it('keeps correction as an explicit action', () => {
    const plan = createPlan({
      messages: [
        { role: 'user', content: 'I want a drink under $8' },
        { role: 'user', content: 'not bubble tea' },
      ],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.HANDLE_CORRECTION);
  });

  it('treats why-the-first-one as an explanation follow-up', () => {
    const plan = createPlan({
      messages: [
        { role: 'user', content: 'Recommend me a cheap lunch near campus.' },
        { role: 'model', content: 'I would start with the first option below.' },
        { role: 'user', content: 'Why the first one?' },
      ],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.EXPLAIN_RECOMMENDATION);
  });

  it('does not turn thanks into another recommendation', () => {
    const plan = createPlan({
      messages: [
        { role: 'user', content: 'rice and lemon tea' },
        { role: 'model', content: 'I would start with rice and lemon tea.' },
        { role: 'user', content: 'thanks' },
      ],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.ACKNOWLEDGE_MESSAGE);
    expect(plan.toolsRequired).not.toContain('MENU_RETRIEVAL');
  });
});
