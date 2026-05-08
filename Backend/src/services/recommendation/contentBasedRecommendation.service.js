const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
};

const normalize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const formatScore = (value) => Number((value || 0).toFixed(2));

const buildText = (menu = {}, restaurant = {}) =>
  normalize([
    menu.name,
    menu.displayName,
    menu.category,
    menu.normalizedCategory,
    menu.majorCategory,
    menu.majorCategoryLabel,
    menu.primaryDishType,
    ...(menu.dishTypes || []),
    ...(menu.proteinTags || []),
    ...(menu.cuisineTags || []),
    ...(menu.mealTags || []),
    menu.imageGroupKey,
    menu.image_group_key,
    restaurant?.name,
    ...(restaurant?.cuisineTypes || []),
  ].filter(Boolean).join(' '));

const hasAnyTextMatch = (text, values = []) =>
  values.some((value) => {
    const term = normalize(value);
    return term && text.includes(term);
  });

const buildProfileTerms = (profile = {}) => {
  const safeProfile = profile || {};

  return {
    cuisines: toArray(safeProfile.preferredCuisine),
    categories: toArray(safeProfile.favoriteFoodCategories),
    drinks: toArray(safeProfile.preferredDrinks),
    dislikes: toArray(safeProfile.dislikedItems),
    modifiers: toArray(safeProfile.preferredModifiers),
  };
};

const MODIFIER_TERMS = {
  spicy: ['spicy', 'chilli', 'chili', 'sichuan', 'tom yum', 'hot and spicy'],
  sweet: ['sweet', 'dessert', 'cake', 'mochi', 'chocolate', 'caramel', 'brown sugar', 'taro', 'milk tea', 'smoothie'],
  vegetarian: ['vegetarian', 'vegan', 'veggie', 'vege', 'tofu', 'falafel', 'plant based', 'plant-based'],
  light: ['light', 'fresh', 'salad', 'wrap', 'soup', 'tea', 'smoothie', 'tofu'],
  filling: ['rice', 'noodle', 'noodles', 'bowl', 'don', 'burger', 'pasta', 'dumpling', 'curry', 'bento'],
};

const modifierMatchesText = (text = '', modifier = '') =>
  (MODIFIER_TERMS[modifier] || [modifier]).some((term) => text.includes(normalize(term)));

const getBudgetScore = ({ price, minBudget, maxBudget }) => {
  const itemPrice = Number(price);
  const minPrice = Number(minBudget);
  const maxPrice = Number(maxBudget);

  if (!Number.isFinite(itemPrice)) return 8;
  if (!Number.isFinite(maxPrice) || maxPrice <= 0) return 8;
  if (itemPrice > maxPrice) return 0;
  if (Number.isFinite(minPrice) && itemPrice < minPrice) return 0;

  const safeMinPrice = Number.isFinite(minPrice) ? Math.min(minPrice, maxPrice) : 0;
  const range = Math.max(1, maxPrice - safeMinPrice);
  const midpoint = safeMinPrice + range / 2;
  const midpointFit = 1 - clamp(Math.abs(itemPrice - midpoint) / Math.max(range / 2, 1), 0, 1);
  const valueFit = clamp((maxPrice - itemPrice) / Math.max(maxPrice, 1), 0, 1);

  return 9 + midpointFit * 4 + valueFit * 2;
};

const getDistanceScore = ({ distanceMinutes, maxDistance }) => {
  const minutes = Number(distanceMinutes);
  const limit = Number(maxDistance);

  if (!Number.isFinite(minutes)) return 5;
  if (!Number.isFinite(limit) || limit <= 0) return 8;
  if (minutes > limit) return 0;

  return 5 + clamp((limit - minutes) / limit, 0, 1) * 5;
};

const getRatingScore = (rating) => {
  const value = Number(rating);
  if (!Number.isFinite(value)) return 5;
  return clamp(value, 0, 5) * 2;
};

const getContentScore = ({ menu, restaurant, selectedCategory }) => {
  const text = buildText(menu, restaurant);
  let score = 0;

  if (selectedCategory && menu.majorCategory === selectedCategory) score += 16;
  if (menu.isMainDish) score += 4;
  if (menu.supportsFoodIntent || menu.supportsDrinkIntent) score += 3;
  if (menu.primaryDishType && text.includes(normalize(menu.primaryDishType))) score += 2;
  if (toArray(menu.dishTypes).length) score += Math.min(4, toArray(menu.dishTypes).length);
  if (toArray(menu.cuisineTags).length || toArray(restaurant?.cuisineTypes).length) score += 2;

  return clamp(score, 0, 25);
};

const getPreferenceScore = ({ menu, restaurant, profile }) => {
  const text = buildText(menu, restaurant);
  const terms = buildProfileTerms(profile);
  let score = 0;

  if (hasAnyTextMatch(text, terms.cuisines)) score += 8;
  if (hasAnyTextMatch(text, terms.categories)) score += 8;
  if (hasAnyTextMatch(text, terms.drinks)) score += 4;
  terms.modifiers.forEach((modifier) => {
    if (modifierMatchesText(text, modifier)) score += modifier === 'vegetarian' ? 9 : 5;
  });
  if (hasAnyTextMatch(text, terms.dislikes)) score -= 12;

  return clamp(score, -12, 26);
};

const getImageScore = (menu = {}) => (menu.imageUrl || menu.imageGroupKey || menu.image_group_key ? 5 : 0);

const buildReasonTags = ({ menu, restaurant, offer, scoreBreakdown, selectedCategory }) => {
  const tags = [];

  if (menu.majorCategoryLabel) tags.push(menu.majorCategoryLabel);
  if (selectedCategory && menu.majorCategory === selectedCategory) tags.push('Content match');
  if (scoreBreakdown.preference > 0) tags.push('Preference fit');
  if (toArray(menu.proteinTags).some((tag) => normalize(tag) === 'vegetarian')) tags.push('Vegetarian option');
  if (scoreBreakdown.budget >= 10) tags.push('Budget fit');
  if (scoreBreakdown.distance >= 8 && offer.distanceLabel) tags.push('Nearby');
  if (Number(menu.rating) >= 4.2 || Number(restaurant?.rating) >= 4.2) tags.push('Highly rated');
  if (scoreBreakdown.image > 0) tags.push('Has photo');

  return [...new Set(tags)].slice(0, 4);
};

const getScoreLabel = (score) => {
  if (score >= 80) return 'Excellent match';
  if (score >= 65) return 'Strong match';
  if (score >= 50) return 'Good match';
  return 'Available match';
};

const getRecommendationNeedLabel = (menu = {}, offer = {}) => {
  const label =
    menu.primaryDishType ||
    menu.normalizedCategory ||
    menu.majorCategoryLabel ||
    offer.categoryLabel ||
    offer.type ||
    menu.category ||
    'food';

  return String(label).replace(/_/g, ' ').toLowerCase();
};

const getDistanceParts = (distanceLabel = '') => {
  const rawLabel = String(distanceLabel || '');
  return {
    walk: rawLabel.match(/\b\d+\s*min\s*walk\b/i)?.[0] || '',
    km: rawLabel.match(/\b\d+(?:\.\d+)?\s*km\b/i)?.[0] || '',
  };
};

const buildConciseSuggestion = ({ menu, offer }) => {
  const needLabel = getRecommendationNeedLabel(menu, offer);
  const distanceParts = getDistanceParts(offer.distanceLabel);
  const priceText = Number.isFinite(Number(offer.price)) ? `$${Number(offer.price).toFixed(2)}` : '';
  const details = [distanceParts.walk, distanceParts.km, priceText || 'Price unavailable'].filter(Boolean).join(' · ');

  return [`Good match for ${needLabel} near UOA`, details].filter(Boolean).join('\n');
};

export const scoreHomepageOffer = ({
  menu,
  restaurant,
  offer,
  profile = null,
  selectedCategory = null,
  minBudget = 5,
  maxBudget = 15,
  distance = 30,
}) => {
  const scoreBreakdown = {
    content: formatScore(getContentScore({ menu, restaurant, selectedCategory })),
    preference: formatScore(getPreferenceScore({ menu, restaurant, profile })),
    budget: formatScore(getBudgetScore({ price: menu.price, minBudget, maxBudget })),
    distance: formatScore(getDistanceScore({ distanceMinutes: offer.distanceMinutes, maxDistance: distance })),
    rating: formatScore(getRatingScore(menu.rating ?? restaurant?.rating)),
    image: formatScore(getImageScore(menu)),
  };

  const rawScore =
    scoreBreakdown.content * 1.4 +
    scoreBreakdown.preference * 1.35 +
    scoreBreakdown.budget * 1.15 +
    scoreBreakdown.distance * 1.0 +
    scoreBreakdown.rating * 1.0 +
    scoreBreakdown.image * 0.8;

  const score = formatScore(clamp((rawScore / 93) * 100, 0, 100));

  return {
    ...offer,
    score,
    scoreLabel: getScoreLabel(score),
    scoreBreakdown,
    reasonTags: buildReasonTags({ menu, restaurant, offer, scoreBreakdown, selectedCategory }),
    suggestion: buildConciseSuggestion({ menu, offer }),
  };
};

export const sortScoredHomepageOffers = (offers = []) =>
  [...offers].sort((a, b) => {
    const scoreDiff = Number(b.score || 0) - Number(a.score || 0);
    if (scoreDiff !== 0) return scoreDiff;

    const imageDiff = Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl));
    if (imageDiff !== 0) return imageDiff;

    const distanceDiff = (a.distanceMinutes ?? 999) - (b.distanceMinutes ?? 999);
    if (distanceDiff !== 0) return distanceDiff;

    const ratingDiff = (b.rating || 0) - (a.rating || 0);
    if (ratingDiff !== 0) return ratingDiff;

    return Number(a.price || 0) - Number(b.price || 0);
  });

const seededJitter = (value = '', seed = 0) => {
  const source = `${value}:${seed}`;
  let hash = 0;

  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) % 1000003;
  }

  return hash / 1000003;
};

export const selectHomepageOfferBatch = ({
  offers = [],
  limit = 10,
  excludeIds = [],
  refreshSeed = 0,
} = {}) => {
  const excluded = new Set(excludeIds.map(String));
  const sortedOffers = sortScoredHomepageOffers(offers);
  const filtered = sortedOffers.filter((offer) => !excluded.has(String(offer.menuId || offer.id)));
  const source = filtered.length >= limit ? filtered : sortedOffers;
  const strongCandidates = source.filter((offer) => Number(offer.score || 0) >= 50);
  const candidatePool = strongCandidates.length >= limit ? strongCandidates : source;

  if (!Number(refreshSeed)) {
    return candidatePool.slice(0, limit);
  }

  const diversified = [...candidatePool].sort((a, b) => {
    const scoreDiff = Number(b.score || 0) - Number(a.score || 0);
    if (Math.abs(scoreDiff) > 8) return scoreDiff;

    const restaurantDiff = String(a.restaurantName || '').localeCompare(String(b.restaurantName || ''));
    const jitterDiff =
      seededJitter(b.menuId || b.id || b.name, refreshSeed) -
      seededJitter(a.menuId || a.id || a.name, refreshSeed);

    return jitterDiff || restaurantDiff;
  });

  const selected = [];
  const restaurantCounts = new Map();

  diversified.forEach((offer) => {
    if (selected.length >= limit) return;

    const restaurantName = offer.restaurantName || 'unknown';
    const currentCount = restaurantCounts.get(restaurantName) || 0;
    if (currentCount >= 2 && diversified.length - selected.length > limit) return;

    selected.push(offer);
    restaurantCounts.set(restaurantName, currentCount + 1);
  });

  if (selected.length < limit) {
    diversified.forEach((offer) => {
      if (selected.length >= limit) return;
      if (!selected.some((item) => String(item.menuId || item.id) === String(offer.menuId || offer.id))) {
        selected.push(offer);
      }
    });
  }

  return selected;
};
