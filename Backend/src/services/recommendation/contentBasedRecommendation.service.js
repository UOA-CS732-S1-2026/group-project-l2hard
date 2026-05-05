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
    menu.category,
    menu.normalizedCategory,
    menu.majorCategory,
    menu.majorCategoryLabel,
    menu.primaryDishType,
    ...(menu.dishTypes || []),
    ...(menu.proteinTags || []),
    ...(menu.cuisineTags || []),
    ...(menu.mealTags || []),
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
  };
};

const getBudgetScore = ({ price, budget }) => {
  const itemPrice = Number(price);
  const maxBudget = Number(budget);

  if (!Number.isFinite(itemPrice) || !Number.isFinite(maxBudget) || maxBudget <= 0) return 8;
  if (itemPrice > maxBudget) return 0;

  const remainingRatio = clamp((maxBudget - itemPrice) / maxBudget, 0, 1);
  return 8 + remainingRatio * 7;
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
  if (hasAnyTextMatch(text, terms.dislikes)) score -= 12;

  return clamp(score, -12, 20);
};

const getImageScore = (menu = {}) => (menu.imageUrl || menu.imageGroupKey || menu.image_group_key ? 5 : 0);

const buildReasonTags = ({ menu, restaurant, offer, scoreBreakdown, selectedCategory }) => {
  const tags = [];

  if (menu.majorCategoryLabel) tags.push(menu.majorCategoryLabel);
  if (selectedCategory && menu.majorCategory === selectedCategory) tags.push('Content match');
  if (scoreBreakdown.preference > 0) tags.push('Preference fit');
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

export const scoreHomepageOffer = ({ menu, restaurant, offer, profile = null, selectedCategory = null, budget = 15, distance = 30 }) => {
  const scoreBreakdown = {
    content: formatScore(getContentScore({ menu, restaurant, selectedCategory })),
    preference: formatScore(getPreferenceScore({ menu, restaurant, profile })),
    budget: formatScore(getBudgetScore({ price: menu.price, budget })),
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
