import { describe, expect, it } from 'vitest';
import { parseAssistantMessage } from '../../../features/chat/utils/chatMessageParser.js';

const mapUrl = 'https://www.google.com/maps/place/Test';

describe('parseAssistantMessage', () => {
  it('maps structured recommendations into card view models', () => {
    const viewModel = parseAssistantMessage({
      role: 'model',
      structuredContent: {
        reply_text: 'Try this.',
        recommendations: [
          {
            id: 'menu-1',
            title: 'Spicy Ramen',
            price: 16.5,
            reason: 'A filling and spicy campus meal.',
            map_url: mapUrl,
            restaurant_name: 'Ramen House',
          },
        ],
      },
    });

    expect(viewModel.type).toBe('recommendation');
    expect(viewModel.intro).toBe('Try this.');
    expect(viewModel.cards[0]).toMatchObject({
      id: 'menu-1',
      dish: 'Spicy Ramen',
      fullReason: 'A filling and spicy campus meal.',
    });
    expect(viewModel.cards[0].restaurants[0]).toMatchObject({ name: 'Ramen House', mapUrl });
  });

  it('maps legacy markdown sections into recommendation cards', () => {
    const viewModel = parseAssistantMessage({
      role: 'model',
      content: `Here are two picks.\n\n## Lemon Chicken Combo\nFood: Lemon Chicken\nPrice: Chicken: $12.00, Tea: $5.00\nRestaurant: [Campus Kitchen](${mapUrl})\nReason: Budget friendly and filling.`,
    });

    expect(viewModel.type).toBe('recommendation');
    expect(viewModel.cards).toHaveLength(1);
    expect(viewModel.cards[0].priceInfo).toMatchObject({
      isCombo: true,
      totalPrice: 17,
    });
  });

  it('returns markdown view model when no cards are present', () => {
    const viewModel = parseAssistantMessage({ role: 'model', content: 'Plain answer' });

    expect(viewModel).toMatchObject({
      type: 'markdown',
      intro: 'Plain answer',
      cards: [],
    });
  });
});
