import { describe, expect, it } from 'vitest';
import { extractRestaurantCards, mapRecommendationToCard } from '../../../features/chat/utils/recommendationCardMapper.js';

const mapUrl = 'https://www.google.com/maps/place/Test';

describe('recommendationCardMapper', () => {
  it('builds a card from structured API recommendation data', () => {
    const card = mapRecommendationToCard({
      menu_id: 'abc',
      title: 'Pork Belly Rice',
      price: 18,
      reason: 'Filling and good value.',
      restaurant_name: 'Rice Bar',
      map_url: mapUrl,
    });

    expect(card).toMatchObject({
      id: 'abc',
      title: 'Pork Belly Rice',
      priceInfo: { isCombo: false, totalPrice: 18 },
    });
    expect(card.reasonTags).toEqual(expect.arrayContaining(['Filling', 'Budget-friendly']));
  });

  it('extracts cards from legacy markdown output', () => {
    const result = extractRestaurantCards(`Intro\n\n## Ramen Pick\nDish: Tonkotsu Ramen\nPrice: $17.50\nRestaurant: Ramen Lab\n[View on map](${mapUrl})\nReason: Rich and filling.`);

    expect(result.intro).toBe('Intro');
    expect(result.cards[0]).toMatchObject({
      title: 'Ramen Pick',
      dish: 'Tonkotsu Ramen',
    });
    expect(result.cards[0].restaurants[0]).toMatchObject({ name: 'Ramen Lab', mapUrl });
  });
});
