/**
 * File responsibility: Convert chat messages into stable render models.
 */
import { buildStructuredCards, buildStructuredIntro, extractRestaurantCards } from './recommendationCardMapper.js';

export const parseAssistantMessage = (message = {}) => {
  if (message.structuredContent) {
    return {
      type: 'recommendation',
      intro: buildStructuredIntro(message.structuredContent),
      cards: buildStructuredCards(message.structuredContent),
    };
  }

  if (message.content) {
    const { intro, cards } = extractRestaurantCards(message.content);
    return {
      type: cards.length > 0 ? 'recommendation' : 'markdown',
      intro,
      cards,
    };
  }

  return { type: 'empty', intro: '', cards: [] };
};
