import { describe, expect, it } from 'vitest';
import { buildFavoriteLookup, isOfferFavorited } from '../../../features/favorites/favoriteKeys.js';

describe('favoriteKeys', () => {
  it('matches offers by menu id', () => {
    const lookup = buildFavoriteLookup([{ menu: { _id: 'menu-1', name: 'Spicy Beef Noodles' } }]);

    expect(isOfferFavorited({ menuId: 'menu-1', name: 'Different title' }, lookup)).toBe(true);
  });

  it('falls back to menu and restaurant names when ids differ', () => {
    const lookup = buildFavoriteLookup([
      { menu: { _id: 'old-id', name: 'Spicy Beef Noodles', restaurant: { name: 'Little Panda Takeaway' } } },
    ]);

    expect(
      isOfferFavorited(
        { menuId: 'new-id', name: '  spicy   beef noodles ', restaurantName: 'Little Panda Takeaway' },
        lookup
      )
    ).toBe(true);
  });
});
