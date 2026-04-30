import { describe, expect, it } from 'vitest';
import { runForkcastAgent } from '../../../src/services/agent/core/agentRuntime.service.js';

const dataset = {
  availableMenuItems: [
    {
      id: 'food-1',
      name: 'Chicken Salad',
      category: 'salad',
      price: 12,
      restaurantId: 'r1',
      restaurantName: 'Campus Cafe',
      googleMapsUrl: 'https://maps.example/cafe',
      distanceFromCampus: 0.5,
      dishTypes: ['salad'],
      cuisineTags: ['cafe'],
    },
    {
      id: 'drink-1',
      name: 'Lemon Tea',
      category: 'drink',
      price: 5,
      restaurantId: 'r1',
      restaurantName: 'Campus Cafe',
      googleMapsUrl: 'https://maps.example/cafe',
      distanceFromCampus: 0.5,
      dishTypes: ['drink'],
      cuisineTags: ['cafe'],
    },
  ],
  availableRestaurants: [{ _id: 'r1', name: 'Campus Cafe' }],
};

describe('Forkcast agent chat flow', () => {
  it('returns combo recommendations with aiMeta', async () => {
    const response = await runForkcastAgent({
      messages: [{ role: 'user', content: 'Can I get salad and lemon tea under $20?' }],
      dataset,
    });

    expect(response.aiMeta.actionType).toBe('RECOMMEND_COMBO');
    expect(response.aiMeta.toolsUsed).toContain('COMBO_BUILDER');
    expect(response.recommendations.length).toBeGreaterThan(0);
  });
});
