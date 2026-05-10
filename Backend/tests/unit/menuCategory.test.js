import { describe, expect, it } from 'vitest';
import { attachMajorCategory } from '../../src/services/menuCategory.service.js';

describe('menu major category classification', () => {
  it('does not treat chipotle as hotpot because it contains pot', () => {
    const menu = attachMajorCategory({
      name: 'Chipotle Burger',
      imageGroupKey: 'chipotle-burger',
    });

    expect(menu.majorCategory).toBe('burger_wrap');
    expect(menu.majorCategoryLabel).toBe('Burgers & Wraps');
  });

  it('does not treat mashed potato rice as hotpot because it contains pot', () => {
    const menu = attachMajorCategory({
      name: 'Mixed Rice with Mashed Potato & Roast Pork',
      imageGroupKey: 'mixed-rice-with-mashed-potato-and-roast-pork',
    });

    expect(menu.majorCategory).toBe('rice');
    expect(menu.majorCategoryLabel).toBe('Rice');
  });

  it('still classifies explicit hot pot titles as soup and hotpot', () => {
    const menu = attachMajorCategory({
      name: 'Beef Hot Pot',
    });

    expect(menu.majorCategory).toBe('soup_hotpot');
    expect(menu.majorCategoryLabel).toBe('Soup & Hotpot');
  });

  it('does not treat brothers as broth soup', () => {
    const menu = attachMajorCategory({
      name: 'Three Brothers Milk Tea',
      imageGroupKey: 'three-brothers-milk-tea',
    });

    expect(menu.majorCategory).toBe('drinks');
    expect(menu.majorCategoryLabel).toBe('Drinks');
  });
});
