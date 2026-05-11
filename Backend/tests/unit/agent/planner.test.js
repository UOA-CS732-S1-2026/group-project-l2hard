import { describe, expect, it } from 'vitest';
import { createPlan } from '../../../src/services/agent/planning/planner.service.js';
import { ACTION_TYPES } from '../../../src/services/agent/actions/actionTypes.js';

describe('Forkcast agent planner', () => {
  const restaurantDataset = {
    availableRestaurants: [
      { _id: 'little-panda', name: 'Little Panda Takeaway' },
      { _id: 'campus-cafe', name: 'Campus Cafe' },
    ],
    availableMenuItems: [],
  };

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

  it('routes food requests with opening-hours constraints to food recommendation', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'I want sushi, is anything open?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.RECOMMEND_FOOD);
    expect(plan.query.openingHoursIntent).toBe(true);
  });

  it('routes cuisine-specific opening-hours questions to opening-hours status', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'Japanese restaurant still open?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.ANSWER_OPENING_HOURS);
    expect(plan.query.cuisines).toContain('japanese');
  });

  it('keeps pure restaurant closing questions on opening-hours status', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'what time does Gong cha close?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.ANSWER_OPENING_HOURS);
  });

  it('routes drink requests with opening-hours constraints to drink recommendation', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'bubble tea open now?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.RECOMMEND_DRINK);
  });

  it('keeps broad open-now checks on opening-hours status', () => {
    const plan = createPlan({
      messages: [{ role: 'user', content: 'is anything still open?' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.ANSWER_OPENING_HOURS);
  });

  it.each(['open time', 'closing time', 'close time', 'hours'])(
    'keeps "%s" follow-up on opening-hours status instead of previous combo recommendation',
    (latestMessage) => {
      const plan = createPlan({
        messages: [
          { role: 'user', content: 'rice and lemon tea' },
          { role: 'model', content: 'I would start with rice and lemon tea.' },
          { role: 'user', content: latestMessage },
        ],
      });

      expect(plan.actionType).toBe(ACTION_TYPES.ANSWER_OPENING_HOURS);
      expect(plan.toolsRequired).not.toContain('MENU_RETRIEVAL');
    }
  );

  it.each([
    'is little panda takeaway opening',
    'little panda takeaway opening hours',
    'is little panda takeaway open',
    'what time does little panda takeaway close',
  ])('routes named restaurant opening-hours question "%s" to status answers', (content) => {
    const plan = createPlan({
      dataset: restaurantDataset,
      messages: [{ role: 'user', content }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.ANSWER_OPENING_HOURS);
    expect(plan.query.hasRestaurantTarget).toBe(true);
    expect(plan.query.restaurantMatches[0].name).toBe('Little Panda Takeaway');
  });

  it('keeps a real takeaway food request on food recommendation', () => {
    const plan = createPlan({
      dataset: restaurantDataset,
      messages: [{ role: 'user', content: 'recommend takeaway food' }],
    });

    expect(plan.actionType).toBe(ACTION_TYPES.RECOMMEND_FOOD);
    expect(plan.query.modifiers).toContain('quick');
  });
});
