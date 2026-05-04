/**
 * This file keeps recommendation safety rules for menu candidates.
 * Main responsibilities:
 * - Block toppings, add-ons, sauces, and extras from meal recommendations.
 * - Provide one shared rule for homepage cards and chat/RAG retrieval.
 */

const normalizeRecommendationText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ADDON_PATTERNS = [
  /(^|\s)(add\s?on|addon|topping|extra|extras)(\s|$)/,
  /(^|\s)(sauce|dressing|syrup|shot|dip)(\s|$)/,
  /(^|\s)(pearls?|tapioca|jelly|popping\s+boba|popping\s+pearls?)(\s|$)/,
  /(^|\s)(extra\s+cheese|cream\s+cheese|whipped\s+cream|ice\s+cream\s+scoop)(\s|$)/,
  /(^|\s)(side\s+of|small\s+side)(\s|$)/,
];

export const isAddonRecommendationItem = (item = {}) => {
  if (item.isAddon) return true;

  const typeText = normalizeRecommendationText([
    item.primaryDishType,
    item.normalizedCategory,
    item.category,
    ...(Array.isArray(item.dishTypes) ? item.dishTypes : []),
  ].filter(Boolean).join(' '));

  if (/(^|\s)(addon|add\s?on|topping|sauce)(\s|$)/.test(typeText)) return true;

  const titleText = normalizeRecommendationText([
    item.name,
    item.displayName,
    item.menuName,
    item.imageGroupKey,
    item.image_group_key,
  ].filter(Boolean).join(' '));

  return ADDON_PATTERNS.some((pattern) => pattern.test(titleText));
};
