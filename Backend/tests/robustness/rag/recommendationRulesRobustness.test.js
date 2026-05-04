import { describe, expect, it } from 'vitest';
import {
  isAddonRecommendationItem,
  isLowValueRecommendationItem,
  isSideSnackItem,
} from '../../../src/services/menuRecommendationRules.service.js';

describe('recommendation item rules robustness', () => {
  it('rejects low-value add-ons and containers', () => {
    expect(isLowValueRecommendationItem({ name: 'Take Away Box', price: 1 })).toBe(true);
    expect(isLowValueRecommendationItem({ name: '1 Scoop Rice', price: 3 })).toBe(true);
    expect(isLowValueRecommendationItem({ name: 'Extra Sauce', price: 2 })).toBe(true);
  });

  it('does not reject proper meals above the price threshold', () => {
    expect(isLowValueRecommendationItem({ name: 'Fried Shrimp Bento Box', price: 16.99 })).toBe(false);
    expect(isAddonRecommendationItem({ name: 'Chicken Fried Rice', price: 19 })).toBe(false);
  });

  it('detects side snacks separately', () => {
    expect(isSideSnackItem({ name: 'Hot Chips', price: 5.9 })).toBe(true);
    expect(isSideSnackItem({ name: 'Chicken Fried Rice', price: 19 })).toBe(false);
  });
});
