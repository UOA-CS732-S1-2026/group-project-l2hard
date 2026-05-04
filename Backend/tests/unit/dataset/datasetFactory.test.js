import { describe, expect, it } from 'vitest';
import { createValidSmallDataset } from '../../fixtures/datasetFactory.js';

describe('Dataset test fixture factory', () => {
  it('creates lookup maps that match available menu and restaurant data', () => {
    const dataset = createValidSmallDataset();

    expect(dataset.availableRestaurants.length).toBeGreaterThan(0);
    expect(dataset.availableMenuItems.length).toBeGreaterThan(0);
    expect(dataset.restaurantById.get('restaurant_salad_bar').name).toBe('Campus Salad Bar');
    expect(dataset.menuItemById.get('menu_caesar_salad').restaurantName).toBe('Campus Salad Bar');
  });
});
