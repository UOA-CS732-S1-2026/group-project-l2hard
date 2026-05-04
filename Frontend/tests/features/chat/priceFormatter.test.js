import { describe, expect, it } from 'vitest';
import { parsePriceInfo } from '../../../features/chat/utils/priceFormatter.js';

describe('parsePriceInfo', () => {
  it('formats a single menu price', () => {
    expect(parsePriceInfo('$12.50')).toMatchObject({
      isCombo: false,
      totalPrice: 12.5,
      displayText: '$12.50',
    });
  });

  it('computes named combo totals', () => {
    expect(parsePriceInfo('Burger: $12.00, Lemon tea: $5.00')).toMatchObject({
      isCombo: true,
      item1Price: 12,
      item2Price: 5,
      totalPrice: 17,
    });
  });
});
