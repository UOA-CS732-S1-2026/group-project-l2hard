/**
 * File responsibility: Map AI and legacy chat recommendation payloads into RecommendationCard view models.
 */
import { FOOD_CARD_BACKGROUND_SRC } from '../../../constants/foodCard.js';
import { normalizeMapLinks } from './mapLinkFormatter.js';
import { parsePriceInfo } from './priceFormatter.js';
import { convertReasonToTags } from './reasonTagFormatter.js';

const extractCardField = (section, label) => {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = section.match(new RegExp(`^${escapedLabel}:\\s*(.+)$`, 'im'));
  return match?.[1]?.trim() ?? '';
};

const buildCardBody = (lines) =>
  lines
    .slice(1)
    .join('\n')
    .replace(/^Food:\s*.+$/gim, '')
    .replace(/^Dish:\s*.+$/gim, '')
    .replace(/^Reason:\s*.+$/gim, '')
    .replace(/^Price:\s*.+$/gim, '')
    .replace(/^Restaurant:\s*.+$/gim, '')
    .replace(/^Includes?:\s*.+$/gim, '')
    .replace(/^Map:.*$/gim, '')
    .replace(/^\[[^\]]+\]\((https?:\/\/[^\s)]+)\)\s*$/gim, '')
    .replace(/^.*\]\((https?:\/\/[^\s)]+)\)\s*$/gim, '')
    .replace(/^https?:\/\/\S+$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const extractRestaurantsAndMaps = (section = '') => {
  const restaurants = [];

  [...section.matchAll(/Restaurant:\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi)].forEach((match) => {
    restaurants.push({ name: match[1].trim(), mapUrl: match[2].trim(), type: 'restaurant' });
  });

  [...section.matchAll(/Map:\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi)].forEach((match) => {
    restaurants.push({ name: match[1].trim(), mapUrl: match[2].trim(), type: 'map' });
  });

  if (restaurants.length === 0) {
    [...section.matchAll(/Restaurant:\s*(.+?)(?=\n|$)/gi)].forEach((match) => {
      const restaurantText = match[1].trim();
      const comboMatch = restaurantText.match(/(.+?)\s+and\s+(.+)/i);
      const afterRestaurant = section.substring(match.index + match[0].length);
      const mapMatches = [...afterRestaurant.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)];

      if (comboMatch) {
        restaurants.push({ name: comboMatch[1].trim(), mapUrl: mapMatches[0]?.[2] || '#', type: 'restaurant' });
        restaurants.push({ name: comboMatch[2].trim(), mapUrl: mapMatches[1]?.[2] || '#', type: 'restaurant' });
        return;
      }

      restaurants.push({ name: restaurantText, mapUrl: mapMatches[0]?.[2] || '#', type: 'restaurant' });
    });
  }

  return restaurants.filter((restaurant, index, self) => index === self.findIndex((item) => item.name === restaurant.name));
};

export const mapLegacySectionToCard = (section, index = 0) => {
  const lines = section.split('\n');
  const title = lines[0].replace(/^##\s+/, '').trim();
  const dish = extractCardField(section, 'Food') || extractCardField(section, 'Dish') || title;
  const fullReason = extractCardField(section, 'Reason');
  const restaurants = extractRestaurantsAndMaps(section);

  return {
    id: `${title}-${index}`,
    title,
    dish,
    reasonTags: convertReasonToTags(fullReason),
    fullReason,
    priceInfo: parsePriceInfo(extractCardField(section, 'Price'), {
      isComboTitle: /combo/i.test(title),
      restaurantCount: restaurants.length,
    }),
    body: buildCardBody(lines),
    restaurants,
    heroImage: FOOD_CARD_BACKGROUND_SRC,
  };
};

export const extractRestaurantCards = (content = '') => {
  const normalizedContent = normalizeMapLinks(content);
  const headingMatches = [...normalizedContent.matchAll(/^##\s+(.+)$/gm)];

  if (headingMatches.length === 0) {
    return { intro: normalizedContent.trim(), cards: [] };
  }

  const intro = normalizedContent.slice(0, headingMatches[0].index).trim();
  const cards = headingMatches.map((match, index) => {
    const sectionStart = match.index ?? 0;
    const sectionEnd = index < headingMatches.length - 1 ? headingMatches[index + 1].index : normalizedContent.length;
    return mapLegacySectionToCard(normalizedContent.slice(sectionStart, sectionEnd).trim(), index);
  });

  return { intro, cards };
};

export const buildStructuredIntro = (structuredContent) =>
  [structuredContent?.reply_text, structuredContent?.follow_up_question].filter(Boolean).join('\n\n').trim();

export const mapRecommendationToCard = (recommendation = {}, index = 0) => {
  const restaurants = Array.isArray(recommendation.restaurants)
    ? recommendation.restaurants.filter((item) => item?.name && item?.mapUrl)
    : recommendation.map_url
      ? [
          {
            name: recommendation.restaurant_name || recommendation.restaurantName || 'Restaurant',
            mapUrl: recommendation.map_url,
            type: 'restaurant',
            distanceLabel: recommendation.distanceLabel || null,
            distanceMinutes: recommendation.distanceMinutes ?? null,
          },
        ]
      : [];

  const numericPrice = Number(recommendation.price);
  const priceBreakdown = recommendation.price_breakdown || recommendation.priceBreakdown || null;

  return {
    id: recommendation.menu_id || recommendation.id || `${recommendation.title || recommendation.name}-${index}`,
    title: recommendation.title || recommendation.name || 'Recommendation',
    dish: recommendation.title || recommendation.name || 'Recommendation',
    reasonTags: convertReasonToTags(recommendation.reason),
    fullReason: recommendation.reason || '',
    priceInfo: priceBreakdown
      ? {
          isCombo: Boolean(priceBreakdown.isCombo),
          items: Array.isArray(priceBreakdown.items) ? priceBreakdown.items : [],
          item1Price: priceBreakdown.item1Price ?? null,
          item2Price: priceBreakdown.item2Price ?? null,
          totalPrice: priceBreakdown.totalPrice ?? (Number.isFinite(numericPrice) ? numericPrice : null),
          displayText: priceBreakdown.displayText || null,
        }
      : {
          isCombo: false,
          items: [],
          item1Price: null,
          item2Price: null,
          totalPrice: Number.isFinite(numericPrice) ? numericPrice : null,
          displayText: Number.isFinite(numericPrice) ? `$${numericPrice.toFixed(2)}` : 'Price unavailable',
        },
    body: recommendation.reason || '',
    distanceLabel: recommendation.distanceLabel || null,
    distanceMinutes: recommendation.distanceMinutes ?? null,
    restaurants: restaurants.map((restaurant) => ({
      ...restaurant,
      distanceLabel: restaurant.distanceLabel || recommendation.distanceLabel || null,
      distanceMinutes: restaurant.distanceMinutes ?? recommendation.distanceMinutes ?? null,
    })),
    heroImage: recommendation.imageUrl || FOOD_CARD_BACKGROUND_SRC,
  };
};

export const buildStructuredCards = (structuredContent) =>
  (structuredContent?.recommendations || []).map(mapRecommendationToCard);
