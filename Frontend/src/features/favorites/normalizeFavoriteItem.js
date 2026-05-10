/**
 * File responsibility: Normalize favorite API records into one shared UI model.
 */
const CATEGORY_KEYWORDS = [
  { label: 'Drinks', keywords: ['drink', 'coffee', 'tea', 'latte', 'smoothie', 'milk'] },
  { label: 'Noodles', keywords: ['noodle', 'ramen', 'udon', 'pho', 'vermicelli', 'soba'] },
  { label: 'Rice', keywords: ['rice', 'don', 'bowl', 'bibimbap'] },
  { label: 'Pasta', keywords: ['pasta', 'fettuccine', 'carbonara', 'spaghetti'] },
  { label: 'Sushi', keywords: ['sushi'] },
  { label: 'Burger', keywords: ['burger', 'wrap'] },
  { label: 'Pizza', keywords: ['pizza'] },
  { label: 'Chicken', keywords: ['chicken', 'karaage', 'katsu', 'wing'] },
  { label: 'Dumplings', keywords: ['dumpling', 'gyoza', 'wonton'] },
];

const normalizeCategoryLabel = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';

  return text
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
};

const detectCuisineFromName = (value) => {
  const lowerValue = String(value || '').toLowerCase();
  const match = CATEGORY_KEYWORDS.find((category) =>
    category.keywords.some((keyword) => lowerValue.includes(keyword))
  );

  return match?.label || '';
};

const formatWalkingTime = (value) => {
  const rawValue = String(value ?? '').toLowerCase();
  const numeric = Number.parseFloat(rawValue.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return '';

  const minutes = rawValue.includes('km')
    ? Math.round((numeric * 1000) / 100)
    : numeric > 60
      ? Math.round(numeric / 100)
      : Math.round(numeric);

  return `${Math.max(1, minutes)} min walk`;
};

const toNumberOrNull = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

export const normalizeFavoriteItem = (item = {}) => {
  const menu = item?.menu || {};
  const restaurant = menu?.restaurant || {};

  const menuName = menu?.name || 'Saved menu item';
  const menuId = menu?._id || item?.menuId || null;
  const restaurantName = restaurant?.name || 'Campus food spot';
  const distanceFromCampus = restaurant?.location?.distanceFromCampus ?? null;
  const walkingTimeLabel = formatWalkingTime(distanceFromCampus);
  const price = toNumberOrNull(menu?.price);
  const rating = toNumberOrNull(menu?.rating);

  const cuisine =
    normalizeCategoryLabel(menu?.majorCategoryLabel) ||
    normalizeCategoryLabel(menu?.majorCategory) ||
    normalizeCategoryLabel(menu?.category) ||
    detectCuisineFromName(menuName) ||
    'Other';

  const detailParts = [
    restaurantName ? `Restaurant: ${restaurantName}` : null,
    price !== null ? `Price: $${price.toFixed(2)}` : null,
    rating !== null ? `Rating: ${rating}` : null,
    walkingTimeLabel ? `Walking time: ${walkingTimeLabel}` : null,
  ].filter(Boolean);

  return {
    id: String(item?._id || menuId || menuName),
    menuId,
    title: menuName,
    dish: menuName,
    body: detailParts.join(' • ') || 'A saved favorite ready to reuse in your next AI search.',
    fullReason: restaurantName ? `${menuName} from ${restaurantName}` : menuName,
    reasonTags: [
      price !== null ? `💰 $${price.toFixed(2)}` : null,
      rating !== null ? `⭐ ${rating}` : null,
      cuisine !== 'Other' ? cuisine : null,
    ].filter(Boolean),
    priceInfo:
      price !== null
        ? {
            isCombo: false,
            totalPrice: price,
            displayText: `$${price.toFixed(2)}`,
          }
        : null,
    heroImage: menu?.imageUrl || '',
    heroImageKey: menu?.imageGroupKey || '',
    restaurants:
      restaurantName && restaurantName !== 'Campus food spot'
        ? [
            {
              name: restaurantName,
              mapUrl: '#',
              type: 'restaurant',
              distanceLabel: walkingTimeLabel || null,
            },
          ]
        : [],
    restaurantName,
    distanceLabel: walkingTimeLabel,
    cuisine,
    savedAt: item?.savedAt || null,
    rating,
    price,
  };
};
