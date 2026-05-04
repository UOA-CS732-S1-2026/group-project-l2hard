/**
 * File responsibility: Normalize Google Maps markdown links for readable chat output.
 */
export const GOOGLE_MAP_LINK_PATTERN = /google\.[^/\s]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|googleusercontent\.com\/maps|maps\./i;

const findLastRestaurantName = (text) => {
  const matches = [...String(text).matchAll(/Restaurant:\s*(.+)/gi)];
  return matches.at(-1)?.[1]?.trim() || null;
};

export const normalizeMapLinks = (content = '') =>
  String(content).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (match, label, href, offset) => {
    if (!GOOGLE_MAP_LINK_PATTERN.test(href) || !/view on map|map/i.test(label.trim())) return match;

    const restaurantName = findLastRestaurantName(String(content).slice(0, offset));
    if (!restaurantName || restaurantName.includes(' and ')) return match;

    return `[${restaurantName}](${href})`;
  });
