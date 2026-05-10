import { describe, expect, it } from 'vitest';
import { buildHomepageEligibleRecords } from '../../src/controllers/menu.controller.js';

const buildRestaurant = (overrides = {}) => ({
  _id: 'restaurant-1',
  name: 'Campus Test Kitchen',
  rating: 4.5,
  isOpenNow: true,
  minutesUntilClose: 90,
  openingStatus: {
    isOpenNow: true,
    minutesUntilClose: 90,
  },
  location: {
    distanceFromCampus: 0.4,
  },
  ...overrides,
});

const buildMenu = (overrides = {}) => ({
  _id: `menu-${overrides.name || 'item'}`,
  restaurantId: 'restaurant-1',
  name: 'Chicken Fried Rice',
  category: 'rice',
  price: 12,
  rating: 4.4,
  isAvailable: true,
  ...overrides,
});

describe('homepage eligibility filtering', () => {
  it('uses the same budget, distance, and arrival-safety filters for type counts and offers', () => {
    const restaurantById = new Map([
      ['restaurant-1', buildRestaurant()],
      ['far-restaurant', buildRestaurant({
        _id: 'far-restaurant',
        location: { distanceFromCampus: 5 },
      })],
      ['closing-restaurant', buildRestaurant({
        _id: 'closing-restaurant',
        minutesUntilClose: 4,
        openingStatus: {
          isOpenNow: true,
          minutesUntilClose: 4,
        },
      })],
    ]);

    const records = buildHomepageEligibleRecords({
      restaurantById,
      minBudget: 6,
      maxBudget: 15,
      maxDistance: 10,
      menus: [
        buildMenu({ _id: 'eligible-rice', name: 'Chicken Fried Rice', price: 12 }),
        buildMenu({ _id: 'over-budget-rice', name: 'Premium Fried Rice', price: 25 }),
        buildMenu({ _id: 'far-rice', restaurantId: 'far-restaurant', name: 'Far Fried Rice', price: 12 }),
        buildMenu({ _id: 'closing-rice', restaurantId: 'closing-restaurant', name: 'Closing Fried Rice', price: 12 }),
      ],
    });

    expect(records).toHaveLength(1);
    expect(records[0].offer.menuId).toBe('eligible-rice');
    expect(records[0].offer.category).toBe('rice');
  });
});
