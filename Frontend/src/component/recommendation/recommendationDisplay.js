/**
 * File responsibility: Format recommendation card display values.
 */
export const formatPrice = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return `$${amount.toFixed(2)}`;
};

export const getCardPriceText = (priceInfo) => {
  if (!priceInfo) return '';

  if (priceInfo.isCombo) {
    if (priceInfo.displayText) return priceInfo.displayText;

    const firstPrice = formatPrice(priceInfo.item1Price);
    const secondPrice = formatPrice(priceInfo.item2Price);
    const totalPrice = formatPrice(priceInfo.totalPrice);

    if (firstPrice && secondPrice && totalPrice) return `${firstPrice} + ${secondPrice} = ${totalPrice}`;
    if (totalPrice) return `Total: ${totalPrice}`;
  }

  return formatPrice(priceInfo.totalPrice) || priceInfo.displayText || 'Price unavailable';
};

export const getWalkingTimeLabel = (distanceLabel, distanceMinutes) => {
  const minutes = Number(distanceMinutes);
  if (Number.isFinite(minutes) && minutes > 0) return `${Math.round(minutes)} min walk`;
  if (!distanceLabel) return '';

  const rawLabel = String(distanceLabel);
  const cleanedLabel = rawLabel
    .replace(/\s*[·•]\s*[\d.]+\s*k?m\b/gi, '')
    .replace(/\b[\d.]+\s*k?m\b/gi, '')
    .replace(/\s*from\s+(you|campus)\b/gi, '')
    .trim();

  return /\bmin\b/i.test(cleanedLabel) || !/\b[\d.]+\s*k?m\b/i.test(rawLabel) ? cleanedLabel : '';
};

const inferNeedLabel = ({ displayDish = '', reasonTags = [] } = {}) => {
  const source = [displayDish, ...reasonTags].filter(Boolean).join(' ').toLowerCase();
  const matchers = [
    ['pasta', /\bpasta\b/],
    ['ramen', /\bramen\b/],
    ['noodles', /\bnoodle|noodles\b/],
    ['rice', /\brice\b/],
    ['burger', /\bburger\b/],
    ['pizza', /\bpizza\b/],
    ['sushi', /\bsushi\b/],
    ['salad', /\bsalad\b/],
    ['tea', /\btea\b/],
    ['coffee', /\bcoffee|latte|mocha|espresso\b/],
    ['drink', /\bdrink|juice|smoothie\b/],
    ['combo', /\bcombo\b|\+/],
  ];

  return matchers.find(([, pattern]) => pattern.test(source))?.[0] || 'food';
};

const getDistanceKmLabel = (...labels) => {
  const rawLabel = labels.filter(Boolean).map(String).join(' ');
  return rawLabel.match(/\b\d+(?:\.\d+)?\s*km\b/i)?.[0] || '';
};

export const getConciseRecommendationBody = ({
  displayDish,
  reasonTags,
  priceInfo,
  distanceLabel,
  distanceMinutes,
  restaurants,
} = {}) => {
  const firstRestaurant = Array.isArray(restaurants) ? restaurants[0] : null;
  const sourceDistanceLabel = distanceLabel || firstRestaurant?.distanceLabel || '';
  const walkingTime = getWalkingTimeLabel(sourceDistanceLabel, distanceMinutes ?? firstRestaurant?.distanceMinutes);
  const kmLabel = getDistanceKmLabel(sourceDistanceLabel, firstRestaurant?.distanceLabel);
  const priceText = getCardPriceText(priceInfo);
  const details = [walkingTime, kmLabel, priceText].filter(Boolean).join(' · ');

  if (!details) return '';

  return [`Good match for ${inferNeedLabel({ displayDish, reasonTags })} near\u00a0UOA`, details].join('\n');
};
