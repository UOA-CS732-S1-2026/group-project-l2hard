import { generateEmbedding } from './embedding.service.js';
import { getFusionWeights, fuseRetrievalScores } from './fusion.service.js';
import { ensureRagIndex, getRagIndexState, readPersistedRagStatus } from './ragIndex.service.js';
import { parseConversationQuery } from './queryParser.service.js';
import { buildDynamicRankingProfile } from './rankingProfile.service.js';
import {
  getCuisineTerms,
  getDrinkTerms,
  getFoodTerms,
  getModifierTerms,
  getProteinTerms,
} from './slotMatcher.service.js';
import { attachDistanceInfo, getDistanceRankingScore } from '../location.service.js';
import { MIN_RECOMMENDATION_PRICE, isAddonRecommendationItem } from '../menuRecommendationRules.service.js';
import {
  attachOpenOnArrivalStatus,
  getRestaurantOpeningStatus,
  hasCompleteOpeningHours,
  isSafelyOpenOnArrival,
} from '../openingHours.service.js';

const tokenize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const LIGHT_POSITIVE_TERMS = ['salad', 'wrap', 'soup', 'tea', 'smoothie', 'fresh'];
const LIGHT_NEGATIVE_TERMS = ['hotpot', 'buffet', 'burger', 'fries', 'pasta', 'kebab', 'panna cotta', 'dessert'];
const JAPANESE_MEAL_TYPES = ['sushi', 'bento', 'ramen', 'donburi', 'karaage', 'gyoza', 'udon', 'curry rice'];
const JAPANESE_NEGATIVE_TERMS = ['burger', 'bao', 'bun', 'corn', 'dessert', 'fries'];
const STEAK_FALLBACK_TERMS = ['steak', 'beef', 'grill'];
const FOOD_SIGNAL_TERMS = ['sushi', 'sashimi', 'bento', 'rice', 'noodle', 'noodles', 'ramen', 'ramyun', 'burger', 'fried shrimp', 'fried giant squid', 'squid', 'shrimp', 'chicken', 'beef', 'pork', 'dumpling', 'wrap', 'roll', 'baoger', 'bao', 'bun', 'toast', 'toastie', 'salad', 'pasta', 'curry', 'meal'];
const DRINK_SIGNAL_TERMS = ['tea', 'milk tea', 'coffee', 'smoothie', 'juice', 'drink', 'frappuccino', 'latte', 'softdrink', 'soft drink', 'coca cola', 'cola', 'coke', 'boba', 'lemonade', 'beer', 'ale', 'wine', 'cocktail'];
const QUICK_DECISION_DRINK_TERMS = ['tea', 'coffee', 'juice', 'smoothie', 'lemon', 'latte', 'frappuccino'];
const PROFILE_MODIFIER_TERMS = {
  spicy: ['spicy', 'chilli', 'chili', 'sichuan', 'tom yum', 'hot and spicy'],
  sweet: ['sweet', 'dessert', 'cake', 'mochi', 'chocolate', 'caramel', 'brown sugar', 'taro', 'milk tea', 'smoothie'],
  vegetarian: ['vegetarian', 'vegan', 'veggie', 'vege', 'tofu', 'falafel', 'plant based', 'plant-based'],
  light: ['light', 'fresh', 'salad', 'wrap', 'soup', 'tea', 'smoothie', 'tofu'],
  filling: ['rice', 'noodle', 'noodles', 'bowl', 'don', 'burger', 'pasta', 'dumpling', 'curry', 'bento'],
};
const GENERIC_MEAL_POSITIVE_TERMS = ['rice', 'noodle', 'noodles', 'ramen', 'ramyun', 'burger', 'wrap', 'bowl', 'toast', 'toastie', 'dumpling', 'curry', 'pasta', 'meal'];
const GENERIC_MEAL_NEGATIVE_TERMS = ['beer', 'ale', 'wine', 'cocktail', 'panna cotta', 'dessert', 'cake', 'cookie', 'ice cream'];

const RECOMMEND_OPEN_RESTAURANTS_ONLY =
  String(process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'true').toLowerCase() !== 'false';

const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
};

const modifierMatchesText = (text = '', modifier = '') =>
  (PROFILE_MODIFIER_TERMS[modifier] || [modifier]).some((term) => text.includes(normalizeText(term)));

const profilePreferenceScore = (text = '', preferenceProfile = {}) => {
  const safePreferenceProfile = preferenceProfile || {};
  let score = 0;
  const cuisines = toArray(safePreferenceProfile.preferredCuisine);
  const categories = toArray(safePreferenceProfile.favoriteFoodCategories);
  const drinks = toArray(safePreferenceProfile.preferredDrinks);
  const dislikes = toArray(safePreferenceProfile.dislikedItems);
  const modifiers = toArray(safePreferenceProfile.preferredModifiers);
  const rankingSignals = safePreferenceProfile.rankingSignals || {};
  const negativeItems = toArray(rankingSignals.negativeItems);
  const negativeTerms = toArray(rankingSignals.negativeTerms);
  const positiveItems = toArray(rankingSignals.positiveItems);
  const positiveTerms = toArray(rankingSignals.positiveTerms);

  cuisines.forEach((term) => { if (text.includes(normalizeText(term))) score += 2.5; });
  categories.forEach((term) => { if (text.includes(normalizeText(term))) score += 2.5; });
  drinks.forEach((term) => { if (text.includes(normalizeText(term))) score += 1.5; });
  modifiers.forEach((modifier) => { if (modifierMatchesText(text, modifier)) score += modifier === 'vegetarian' ? 4 : 2.5; });
  dislikes.forEach((term) => { if (text.includes(normalizeText(term))) score -= 8; });
  positiveItems.forEach((term) => { if (text.includes(normalizeText(term))) score += 5; });
  positiveTerms.forEach((term) => { if (text.includes(normalizeText(term))) score += 2; });
  negativeItems.forEach((term) => { if (text.includes(normalizeText(term))) score -= 16; });
  negativeTerms.forEach((term) => { if (text.includes(normalizeText(term))) score -= 6; });

  return score;
};

const keywordScore = (content = '', keywords = []) => {
  if (!keywords.length) return 0;
  const haystack = tokenize(content);
  return keywords.reduce((score, keyword) => score + (haystack.includes(keyword) ? 1.5 : 0), 0);
};

const titleKeywordScore = (document = {}, keywords = []) => {
  const title = String(document.descriptiveFields?.title || document.metadata?.menuName || '').toLowerCase();
  return keywords.reduce((score, keyword) => score + (title.includes(keyword) ? 2 : 0), 0);
};

const buildDocumentLookup = (documents = []) => new Map(documents.map((document) => [document.id, document]));
const toRankedEntries = (entries = [], lookup) => entries.map((entry) => ({ ...entry, document: lookup.get(entry.documentId) || entry.document }));

const buildCandidateText = (candidate = {}) => normalizeText([
  candidate.name,
  candidate.category,
  candidate.normalizedCategory,
  candidate.primaryDishType,
  ...(candidate.dishTypes || []),
  ...(candidate.proteinTags || []),
  ...(candidate.cuisineTags || []),
  ...(candidate.restaurantCuisineTypes || []),
].filter(Boolean).join(' '));

const buildDocumentText = (document = {}) => normalizeText([
  document.descriptiveFields?.title,
  document.metadata?.menuName,
  document.metadata?.category,
  document.metadata?.normalizedCategory,
  document.metadata?.primaryDishType,
  ...(document.metadata?.dishTypes || []),
  ...(document.metadata?.proteinTags || []),
  ...(document.metadata?.cuisineTypes || []),
  ...(document.metadata?.restaurantCuisineTypes || []),
].filter(Boolean).join(' '));

const buildDocumentTitleText = (document = {}) => normalizeText([
  document.descriptiveFields?.title,
  document.metadata?.menuName,
  document.source?.name,
].filter(Boolean).join(' '));

const buildCandidateTitleText = (candidate = {}) => normalizeText([
  candidate.name,
  candidate.menuName,
].filter(Boolean).join(' '));

const includesAny = (text = '', terms = []) => {
  const normalizedText = ` ${normalizeText(text)} `;
  return terms.some((term) => {
    const normalizedTerm = normalizeText(term);
    return normalizedTerm && normalizedText.includes(` ${normalizedTerm} `);
  });
};

const hasTitleExactMatch = (titleText = '', exactTerms = []) =>
  exactTerms.some((term) => {
    const normalizedTerm = normalizeText(term).replace(/_/g, ' ');
    return normalizedTerm && titleText.includes(normalizedTerm);
  });

const expandedSlotTerms = (query = {}) => ({
  food: getFoodTerms(query.requestedFoods || []),
  drink: getDrinkTerms((query.requestedDrinks || []).filter((type) => type !== 'drink')),
  protein: getProteinTerms(query.proteins || query.requestedProteins || []),
  proteinExact: toArray(query.requestedProteinTerms),
  drinkExact: toArray(query.requestedDrinkTerms),
  cuisine: getCuisineTerms(query.cuisines || []),
  modifier: getModifierTerms(query.modifiers || []),
  excludedFood: getFoodTerms(query.excludedFoods || []),
  excludedDrink: getDrinkTerms(query.excludedDrinks || []),
  excludedProtein: getProteinTerms(query.excludedProteins || []),
  excludedModifier: getModifierTerms(query.excludedModifiers || []),
});

const getRequestedDrinkMatchTerms = (query = {}) => {
  const exactTerms = toArray(query.requestedDrinkTerms).filter((term) => normalizeText(term) !== 'drink');
  if (exactTerms.length) return exactTerms;
  return toArray(query.requestedDrinks).filter((type) => type !== 'drink');
};

const violatesNegativeSlots = (text = '', query = {}) => {
  const terms = expandedSlotTerms(query);
  return includesAny(text, [
    ...terms.excludedFood,
    ...terms.excludedDrink,
    ...terms.excludedProtein,
    ...terms.excludedModifier,
  ]);
};

const scoreSlotMatch = (text = '', query = {}) => {
  const terms = expandedSlotTerms(query);
  let score = 0;

  if (terms.food.length && includesAny(text, terms.food)) score += 10;
  if (terms.proteinExact.length && includesAny(text, terms.proteinExact)) score += 18;
  else if (terms.protein.length && includesAny(text, terms.protein)) score += 12;
  if (terms.drinkExact.length && includesAny(text, terms.drinkExact)) score += 16;
  else if (terms.drink.length && includesAny(text, terms.drink)) score += 10;
  if (terms.cuisine.length && includesAny(text, terms.cuisine)) score += 6;
  if ((query.modifiers || []).includes('cheap')) score += 2;
  if ((query.modifiers || []).includes('filling') && includesAny(text, ['rice', 'noodle', 'noodles', 'bento', 'burger', 'dumpling', 'curry', 'pasta'])) score += 5;
  if ((query.modifiers || []).includes('healthy') && includesAny(text, ['salad', 'wrap', 'tofu', 'vegan', 'fresh'])) score += 5;
  if ((query.modifiers || []).includes('spicy') && includesAny(text, ['spicy', 'chilli', 'chili', 'sichuan', 'tom yum'])) score += 4;
  if ((query.modifiers || []).includes('sweet') && includesAny(text, PROFILE_MODIFIER_TERMS.sweet)) score += 4;
  if ((query.modifiers || []).includes('vegetarian') && includesAny(text, PROFILE_MODIFIER_TERMS.vegetarian)) score += 7;

  return score;
};

const hasFoodSignal = (text = '') => includesAny(text, FOOD_SIGNAL_TERMS);
const hasDrinkSignal = (text = '') => includesAny(text, DRINK_SIGNAL_TERMS);
const hasPrimaryDrinkSignal = (value = '') => includesAny(value, DRINK_SIGNAL_TERMS);

const isDrinkLike = (metadata = {}) => {
  const primaryText = normalizeText([
    metadata.category,
    metadata.normalizedCategory,
    metadata.primaryDishType,
  ].filter(Boolean).join(' '));
  const text = normalizeText([
    metadata.menuName,
    metadata.name,
    metadata.category,
    metadata.normalizedCategory,
    metadata.primaryDishType,
    ...(metadata.dishTypes || []),
    ...(metadata.proteinTags || []),
  ].filter(Boolean).join(' '));

  if (metadata.supportsDrinkIntent) return true;
  if (hasPrimaryDrinkSignal(primaryText)) return true;
  if (hasFoodSignal(text)) return false;
  return hasDrinkSignal(text);
};

const isFoodLike = (metadata = {}) => {
  const text = buildDocumentText({ metadata });
  if (hasFoodSignal(text)) return true;
  if (metadata.supportsFoodIntent) return true;
  if (metadata.isMainDish || metadata.isSide) return true;
  return false;
};

const isSnackOnly = (metadata = {}) => {
  const primary = normalizeText(metadata.primaryDishType || '');
  return ['dessert', 'fries', 'bun', 'dumpling', 'side', 'snack', 'corn'].includes(primary) || Boolean(metadata.isSide);
};


const isPureDrinkCandidate = (candidate = {}) => {
  const primaryText = normalizeText([
    candidate.category,
    candidate.normalizedCategory,
    candidate.primaryDishType,
  ].filter(Boolean).join(' '));
  const text = buildCandidateText(candidate);
  if (candidate.supportsDrinkIntent) return true;
  if (hasPrimaryDrinkSignal(primaryText)) return true;
  if (hasFoodSignal(text)) return false;
  return hasDrinkSignal(text);
};

const isComboMealCandidate = (candidate = {}) => {
  const text = buildCandidateText(candidate);
  return /(combo|meal deal|set meal)/.test(text) || candidate.primaryDishType === 'combo';
};

const broadMealPreferenceScore = (text = '', metadata = {}, query = {}) => {
  const primaryNeed = query.preferenceProfile?.primaryNeed;
  if (!['cheap_food', 'generic_food'].includes(primaryNeed)) return 0;

  let score = 0;
  if (isFoodLike(metadata)) score += 4;
  if (isDrinkLike(metadata)) score -= 14;
  if (metadata.isMainDish) score += 5;
  if (metadata.isSide) score -= primaryNeed === 'cheap_food' ? 2 : 5;
  if (GENERIC_MEAL_POSITIVE_TERMS.some((term) => text.includes(term))) score += primaryNeed === 'cheap_food' ? 6 : 5;
  if (GENERIC_MEAL_NEGATIVE_TERMS.some((term) => text.includes(term))) score -= 10;
  if (!query.isComboRequest && /\b(with drink|drink)\b/.test(text)) score -= 7;
  if (primaryNeed === 'cheap_food') score += 3;
  return score;
};

const isOpenRecommendationCandidate = (candidate = {}) =>
  !RECOMMEND_OPEN_RESTAURANTS_ONLY || candidate.isOpenNow === true || candidate.openingStatus?.isOpenNow === true;

const resolveLiveRestaurant = (candidate = {}, dataset = {}) =>
  dataset.restaurantById?.get(String(candidate.restaurantId)) || null;

const hasUsableOpeningHours = (restaurant = {}) =>
  Array.isArray(restaurant.openingHours) &&
  restaurant.openingHours.length > 0 &&
  hasCompleteOpeningHours(restaurant);

const mergeLiveOpeningStatus = (candidate = {}, dataset = {}, { now = new Date(), timezone = 'Pacific/Auckland' } = {}) => {
  const restaurant = resolveLiveRestaurant(candidate, dataset);
  if (!restaurant) return candidate;
  const openingStatus = hasUsableOpeningHours(restaurant)
    ? getRestaurantOpeningStatus(restaurant, { now, timezone })
    : (restaurant.openingStatus || candidate.openingStatus || null);

  return {
    ...candidate,
    openingHours: restaurant.openingHours || candidate.openingHours || [],
    openingStatus,
    isOpenNow: openingStatus?.isOpenNow === true || restaurant.isOpenNow === true,
    opensTodayAt: openingStatus?.open || restaurant.opensTodayAt || null,
    closesTodayAt: openingStatus?.close || restaurant.closesTodayAt || null,
    minutesUntilClose: openingStatus?.minutesUntilClose ?? restaurant.minutesUntilClose ?? candidate.minutesUntilClose ?? null,
  };
};

const getCandidateTravelMinutes = (candidate = {}, query = {}) => {
  if (Number.isFinite(Number(candidate.distanceMinutes))) return Number(candidate.distanceMinutes);
  if (Number.isFinite(Number(query.maxWalkingMinutes))) return Number(query.maxWalkingMinutes);
  return null;
};

const attachArrivalSafety = (candidate = {}, query = {}, { now = new Date(), timezone = 'Pacific/Auckland' } = {}) => attachOpenOnArrivalStatus(candidate, {
  travelMinutes: getCandidateTravelMinutes(candidate, query),
  now,
  timezone,
});

const isSafeRecommendationCandidate = (candidate = {}, query = {}, { now = new Date(), timezone = 'Pacific/Auckland' } = {}) =>
  isOpenRecommendationCandidate(candidate) && isSafelyOpenOnArrival(candidate, {
    travelMinutes: getCandidateTravelMinutes(candidate, query),
    now,
    timezone,
  });

const isOpenMenuDocument = (document = {}, dataset = {}, { now = new Date(), timezone = 'Pacific/Auckland' } = {}) => {
  if (!RECOMMEND_OPEN_RESTAURANTS_ONLY) return true;
  const restaurant = dataset.restaurantById?.get(String(document.metadata?.restaurantId || document.source?.restaurantId));
  if (!restaurant) return false;
  if (!hasUsableOpeningHours(restaurant)) return restaurant.isOpenNow === true || restaurant.openingStatus?.isOpenNow === true;
  return getRestaurantOpeningStatus(restaurant, { now, timezone }).isOpenNow === true;
};

const hasValidCandidatePrice = (candidate = {}) => {
  if (candidate.price === null || candidate.price === undefined || candidate.price === '') return true;
  const price = Number(candidate.price);
  return Number.isFinite(price) && price >= MIN_RECOMMENDATION_PRICE;
};

const dedupeCandidates = (candidates = []) => {
  const seen = new Set();
  return candidates.filter((candidate) => {
    const key = [candidate.name, candidate.restaurantName, candidate.price]
      .map((value) => String(value ?? '').toLowerCase().trim())
      .join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const toCandidateFromDocument = (document = {}, score = 0) => {
  const source = document?.source;
  const metadata = document?.metadata || {};
  if (!source) return null;

  return {
    ...source,
    score,
    scoreBreakdown: null,
    normalizedCategory: metadata.normalizedCategory || metadata.category || '',
    proteinTags: metadata.proteinTags || [],
    cuisineTags: metadata.cuisineTypes || [],
    dishTypes: metadata.dishTypes || [],
    primaryDishType: metadata.primaryDishType || null,
    isAddon: Boolean(metadata.isAddon),
    isMainDish: Boolean(metadata.isMainDish),
    isSide: Boolean(metadata.isSide),
    isDrink: isDrinkLike(metadata),
    isFood: isFoodLike(metadata),
    openingHours: metadata.openingHours || source.openingHours || [],
    openingStatus: metadata.openingStatus || source.openingStatus || null,
    isOpenNow: metadata.isOpenNow === true || source.isOpenNow === true,
    opensTodayAt: metadata.opensTodayAt || source.opensTodayAt || null,
    closesTodayAt: metadata.closesTodayAt || source.closesTodayAt || null,
    minutesUntilClose: metadata.minutesUntilClose ?? source.minutesUntilClose ?? null,
    restaurantCuisineTypes: metadata.restaurantCuisineTypes || metadata.cuisineTypes || [],
    supportsDrinkIntent: Boolean(metadata.supportsDrinkIntent),
    supportsFoodIntent: Boolean(metadata.supportsFoodIntent),
    evidence: [`Category: ${metadata.normalizedCategory || metadata.category || 'unknown'}`, `Restaurant: ${source.restaurantName || 'unknown'}`],
  };
};

const priceBonus = (price, budget, { isCheapDrink = false } = {}) => {
  if (budget == null || !Number.isFinite(Number(price))) return 0;
  const numericPrice = Number(price);
  const numericBudget = Number(budget);
  if (numericPrice > numericBudget) return -8;
  const remaining = numericBudget - numericPrice;
  if (isCheapDrink) return 4 + Math.min(3, remaining / 2);
  return 3 + Math.min(2, remaining / 4);
};

const affordabilityBonus = (price, query = {}, { isCheapDrink = false } = {}) => {
  if (query.budget != null || !Number.isFinite(Number(price))) return 0;
  const wantsCheap = (query.modifiers || []).includes('cheap') || query.preferenceProfile?.primaryNeed === 'cheap_drink';
  if (!wantsCheap) return 0;

  const numericPrice = Number(price);
  if (isCheapDrink) return Math.max(0, 5 - numericPrice / 2);
  return Math.max(0, 4 - numericPrice / 5);
};

const hasHardBudget = (query = {}) =>
  query.budgetMentioned && query.budget != null && Number.isFinite(Number(query.budget));

const cuisineMatchScore = (metadata = {}, query = {}) => {
  const requestedCuisines = query.cuisines || [];
  if (!requestedCuisines.length) return 0;
  const direct = (metadata.cuisineTypes || []).map((item) => String(item).toLowerCase());
  const restaurantOnly = (metadata.restaurantCuisineTypes || []).map((item) => String(item).toLowerCase());
  let score = 0;
  requestedCuisines.forEach((cuisine) => {
    if (direct.includes(cuisine)) score += 4;
    else if (restaurantOnly.includes(cuisine)) score += 1;
    else score -= 2.5;
  });
  return score;
};

const semanticScore = (document, query, rankingProfile = null) => {
  const metadata = document.metadata || {};
  const text = buildDocumentText(document);
  const titleText = buildDocumentTitleText(document);
  const exactDishTerms = query.requestedExactDishTerms || [];
  const weights = rankingProfile?.rerankWeights || {};
  let score = 0;

  if (exactDishTerms.length) {
    if (hasTitleExactMatch(titleText, exactDishTerms)) score += weights.titleExact || 18;
    else if (rankingProfile?.hardRules?.requireTitleExactMatch) score -= 18;
  }

  if (query.intent === 'food') score += isFoodLike(metadata) ? 3 : -6;
  if (query.intent === 'drink') score += isDrinkLike(metadata) ? 3 : -6;
  if (query.intent === 'combo') score += isFoodLike(metadata) || isDrinkLike(metadata) ? 2 : -5;

  if (query.requiresMainDish) {
    if (metadata.isMainDish) score += 3;
    if (metadata.isSide) score -= 4;
  }

  if (metadata.isAddon) score -= 10;
  if (violatesNegativeSlots(text, query)) score -= 40;
  score += scoreSlotMatch(text, query);
  if (query.hard_constraints?.excludeDrinkOnlyForFood && isDrinkLike(metadata) && !isFoodLike(metadata)) score -= 10;
  if (query.hard_constraints?.excludeSnackOnlyForJapanese && isSnackOnly(metadata)) score -= 5;

  (query.requestedFoods || []).forEach((term) => {
    if (text.includes(term)) score += 4;
  });
  (query.requestedDrinks || []).forEach((term) => {
    if (text.includes(term)) score += 5;
  });
  (query.requestedDishTerms || []).forEach((term) => {
    if (text.includes(String(term).replace(/_/g, ' '))) score += 3;
  });
  (query.proteins || []).forEach((protein) => {
    if (text.includes(protein)) score += 3;
  });

  score += cuisineMatchScore(metadata, query);
  score += profilePreferenceScore(text, query.preferenceProfile);

  if (query.preferenceProfile?.primaryNeed === 'light_food') {
    if (LIGHT_POSITIVE_TERMS.some((term) => text.includes(term))) score += 4;
    if (LIGHT_NEGATIVE_TERMS.some((term) => text.includes(term))) score -= 8;
  }

  if (query.preferenceProfile?.primaryNeed === 'japanese_lunch') {
    if (JAPANESE_MEAL_TYPES.some((term) => text.includes(term))) score += 3;
    if (JAPANESE_NEGATIVE_TERMS.some((term) => text.includes(term))) score -= 7;
    if (isDrinkLike(metadata)) score -= 8;
  }

  if (query.preferenceProfile?.primaryNeed === 'cheap_drink') {
    if (isDrinkLike(metadata)) score += 3;
    if (isFoodLike(metadata) && !isDrinkLike(metadata)) score -= 9;
    score += priceBonus(metadata.price, query.budget, { isCheapDrink: true });
    score += affordabilityBonus(metadata.price, query, { isCheapDrink: true });
  } else {
    score += priceBonus(metadata.price, query.budget);
    score += affordabilityBonus(metadata.price, query);
  }

  score += broadMealPreferenceScore(text, metadata, query);

  if (query.preferenceProfile?.primaryNeed === 'steak_exact') {
    if (text.includes('steak')) score += 5;
    else if (text.includes('beef')) score += 2;
    else if (isDrinkLike(metadata)) score -= 10;
  }

  if (Number(metadata.rating) >= 4.3) score += 0.75;
  return score;
};

const businessRuleBonus = (document, query) => {
  const metadata = document.metadata || {};
  let score = 0;
  if (query.budget != null && Number.isFinite(metadata.price)) score += metadata.price <= query.budget ? 1.5 : -5;
  if (Number(metadata.rating) >= 4) score += 0.5;
  if (metadata.isAddon) score -= 8;
  if (query.requiresMainDish && metadata.isSide) score -= 4;
  if (query.intent === 'drink' && !isDrinkLike(metadata)) score -= 6;
  return score;
};

const scoreFoodCandidate = (candidate = {}, query = {}, rankingProfile = null) => {
  let score = Number(candidate.score || 0);
  score += getDistanceRankingScore(candidate, query);
  const text = buildCandidateText(candidate);
  const titleText = buildCandidateTitleText(candidate);
  const exactDishTerms = query.requestedExactDishTerms || [];
  const weights = rankingProfile?.rerankWeights || {};

  if (exactDishTerms.length) {
    if (hasTitleExactMatch(titleText, exactDishTerms)) score += weights.titleExact || 24;
    else if (rankingProfile?.hardRules?.requireTitleExactMatch) score -= weights.negativePenalty || 35;
  }

  const requestedFoodTerms = getFoodTerms(query.requestedFoods || []);
  if (requestedFoodTerms.length && includesAny(titleText, requestedFoodTerms)) {
    score += weights.titleKeyword || 8;
  }

  if (violatesNegativeSlots(text, query)) score -= weights.negativePenalty || 40;
  score += scoreSlotMatch(text, query);
  if (isPureDrinkCandidate(candidate)) score -= 12;
  if (candidate.isAddon) score -= 10;
  if (candidate.isSide && query.requiresMainDish) score -= 5;

  (query.requestedFoods || []).forEach((term) => {
    if (text.includes(term)) score += 5;
  });
  (query.proteins || []).forEach((protein) => {
    if (text.includes(protein)) score += 3;
  });
  (query.cuisines || []).forEach((cuisine) => {
    if (text.includes(cuisine)) score += 3;
  });

  if (query.preferenceProfile?.primaryNeed === 'light_food') {
    if (LIGHT_POSITIVE_TERMS.some((term) => text.includes(term))) score += 4;
    if (LIGHT_NEGATIVE_TERMS.some((term) => text.includes(term))) score -= 9;
  }

  if (query.preferenceProfile?.primaryNeed === 'japanese_lunch') {
    if (JAPANESE_MEAL_TYPES.some((term) => text.includes(term))) score += 4;
    if (JAPANESE_NEGATIVE_TERMS.some((term) => text.includes(term))) score -= 8;
    if (candidate.isSide) score -= 4;
  }

  if (query.preferenceProfile?.primaryNeed === 'steak_exact') {
    if (text.includes('steak')) score += 6;
    else if (/(beef.*(rice|bowl|fried rice|noodle|noodles|soup))/.test(text)) score += 4;
    else if (/beef/.test(text)) score += 1;
    else score -= 5;
    if (/(burger|bun|dumpling|salad|tea|fries|drink|dessert|snack)/.test(text)) score -= 9;
  }

  if (query.preferenceProfile?.primaryNeed === 'cheap_food') {
    if (includesAny(titleText, ['rice', 'noodle', 'noodles', 'bowl', 'burger', 'toast', 'wrap', 'dumpling', 'meal', 'curry'])) score += 8;
    if (includesAny(titleText, ['quail egg', 'egg only', 'extra egg', 'side'])) score -= 18;
    if (!candidate.isMainDish && !GENERIC_MEAL_POSITIVE_TERMS.some((term) => titleText.includes(term))) score -= 8;
  }

  score += broadMealPreferenceScore(text, candidate, query);

  score += profilePreferenceScore(text, query.preferenceProfile);
  score += priceBonus(candidate.price, query.budget);
  score += affordabilityBonus(candidate.price, query);
  return score;
};

const scoreDrinkCandidate = (candidate = {}, query = {}) => {
  let score = Number(candidate.score || 0);
  score += getDistanceRankingScore(candidate, query);
  const text = buildCandidateText(candidate);
  if (violatesNegativeSlots(text, query)) score -= 40;
  score += scoreSlotMatch(text, query);
  if (!isPureDrinkCandidate(candidate)) score -= 12;
  if (candidate.isAddon) score -= 4;

  (query.requestedDrinks || []).forEach((term) => {
    if (text.includes(term.replace(/_/g, ' ')) || text.includes(term)) score += 6;
  });

  if (query.correctedEntities?.removedDrinkTypes?.includes('bubble_tea') && text.includes('bubble tea')) score -= 12;
  if (query.preferenceProfile?.primaryNeed?.includes('lemon_tea')) {
    if (text.includes('lemon tea')) score += 7;
    else if (text.includes('tea')) score += 3;
    if (text.includes('bubble tea') || text.includes('boba')) score -= 10;
  }

  if (query.preferenceProfile?.primaryNeed === 'cheap_drink') {
    if (includesAny(text, QUICK_DECISION_DRINK_TERMS)) score += 4;
    else if (/\bdrink\b/.test(text)) score -= 2;
  }

  score += profilePreferenceScore(text, query.preferenceProfile);
  score += priceBonus(candidate.price, query.budget, { isCheapDrink: true });
  score += affordabilityBonus(candidate.price, query, { isCheapDrink: true });
  return score;
};

const buildComboCandidate = (foodCandidates = [], drinkCandidates = [], query = {}, rankingProfile = null) => {
  if (!(query.isComboRequest || query.intent === 'combo')) return null;
  const sortedFoods = dedupeCandidates([...foodCandidates])
    .filter((item) => !item.isAddon && !item.isDrink && hasValidCandidatePrice(item))
    .sort((a, b) => scoreFoodCandidate(b, query, rankingProfile) - scoreFoodCandidate(a, query, rankingProfile))
    .slice(0, 6);
  const sortedDrinks = dedupeCandidates([...drinkCandidates])
    .filter((item) => isPureDrinkCandidate(item) && item.isDrink && hasValidCandidatePrice(item))
    .sort((a, b) => scoreDrinkCandidate(b, query) - scoreDrinkCandidate(a, query))
    .slice(0, 6);

  let best = null;
  for (const food of sortedFoods) {
    for (const drink of sortedDrinks) {
      const total = Number(food.price || 0) + Number(drink.price || 0);
      if (hasHardBudget(query) && total > Number(query.budget)) continue;
      const comboScore = scoreFoodCandidate(food, query, rankingProfile) + scoreDrinkCandidate(drink, query);
      const requestedDrinkTerms = getRequestedDrinkMatchTerms(query);
      const exactDrinkMatch = requestedDrinkTerms.length
        ? includesAny(buildCandidateText(drink), getDrinkTerms(requestedDrinkTerms))
        : true;
      const candidate = {
        food,
        drink,
        items: [food, drink],
        total,
        score: comboScore,
        matchMeta: {
          exactFoodMatch: (query.requestedFoods || []).length ? includesAny(buildCandidateText(food), getFoodTerms(query.requestedFoods || [])) : true,
          exactDrinkMatch,
          missingRequestedDrink: exactDrinkMatch ? null : (requestedDrinkTerms[0] || null),
          fallbackDrinkType: exactDrinkMatch ? null : 'tea',
          totalBudgetFit: query.budget == null ? true : total <= Number(query.budget),
        },
      };
      if (!best || candidate.score > best.score) best = candidate;
    }
  }
  return best;
};

const buildFallbackComboCandidate = (foodCandidates = [], drinkCandidates = [], query = {}, rankingProfile = null) => {
  if (!(query.isComboRequest || query.intent === 'combo')) return null;

  const sortedFoods = dedupeCandidates([...foodCandidates])
    .filter((item) => !item.isAddon && !item.isDrink && hasValidCandidatePrice(item))
    .sort((a, b) => scoreFoodCandidate(b, query, rankingProfile) - scoreFoodCandidate(a, query, rankingProfile))
    .slice(0, 8);
  const sortedDrinks = dedupeCandidates([...drinkCandidates])
    .filter((item) => isPureDrinkCandidate(item) && item.isDrink && !isComboMealCandidate(item) && hasValidCandidatePrice(item))
    .sort((a, b) => scoreDrinkCandidate(b, query) - scoreDrinkCandidate(a, query))
    .slice(0, 8);

  if (!sortedFoods.length || !sortedDrinks.length) return null;

  let bestWithinBudget = null;
  let bestNearBudget = null;

  for (const food of sortedFoods) {
    for (const drink of sortedDrinks) {
      const total = Number(food.price || 0) + Number(drink.price || 0);
      const score = scoreFoodCandidate(food, query, rankingProfile) + scoreDrinkCandidate(drink, query);
      const requestedDrinkTerms = getRequestedDrinkMatchTerms(query);
      const exactDrinkMatch = requestedDrinkTerms.length
        ? includesAny(buildCandidateText(drink), getDrinkTerms(requestedDrinkTerms))
        : false;
      const candidate = {
        food,
        drink,
        items: [food, drink],
        total,
        score,
        matchMeta: {
          exactFoodMatch: includesAny(buildCandidateText(food), getFoodTerms(query.requestedFoods || [])),
          exactDrinkMatch,
          missingRequestedDrink: exactDrinkMatch ? null : (requestedDrinkTerms[0] || null),
          fallbackDrinkType: exactDrinkMatch ? null : 'tea',
          totalBudgetFit: query.budget == null ? true : total <= Number(query.budget),
        },
      };

      if (!hasHardBudget(query) || total <= Number(query.budget)) {
        if (!bestWithinBudget || candidate.score > bestWithinBudget.score) bestWithinBudget = candidate;
      } else if (!bestNearBudget || (total - Number(query.budget)) < (bestNearBudget.total - Number(query.budget))) {
        bestNearBudget = candidate;
      }
    }
  }

  return bestWithinBudget || bestNearBudget;
};

const buildComboSlotRequests = (query = {}) => [
  ...toArray(query.requestedFoods).map((slot) => ({ kind: 'food', slot, terms: getFoodTerms([slot]) })),
  ...toArray(query.requestedDrinkTerms?.length ? query.requestedDrinkTerms : query.requestedDrinks)
    .filter((slot) => slot && slot !== 'drink')
    .map((slot) => ({ kind: 'drink', slot, terms: getDrinkTerms([slot]) })),
];

const scoreComboSlotCandidate = (candidate = {}, slotRequest = {}, query = {}, rankingProfile = null) =>
  slotRequest.kind === 'drink'
    ? scoreDrinkCandidate(candidate, query)
    : scoreFoodCandidate(candidate, query, rankingProfile);

const candidateMatchesComboSlot = (candidate = {}, slotRequest = {}) => {
  if (candidate.isAddon || !hasValidCandidatePrice(candidate)) return false;
  if (slotRequest.kind === 'drink' && !isPureDrinkCandidate(candidate)) return false;
  if (slotRequest.kind === 'food' && isPureDrinkCandidate(candidate)) return false;

  return includesAny(buildCandidateText(candidate), slotRequest.terms);
};

const buildRequestedBundleComboCandidate = (candidates = [], query = {}, rankingProfile = null) => {
  if (!(query.isComboRequest || query.intent === 'combo')) return null;
  const slotRequests = buildComboSlotRequests(query);
  if (slotRequests.length < 2) return null;

  const usedIds = new Set();
  const items = [];
  let score = 0;

  for (const slotRequest of slotRequests) {
    const match = dedupeCandidates(candidates)
      .filter((candidate) => !usedIds.has(String(candidate.id)) && candidateMatchesComboSlot(candidate, slotRequest))
      .sort((a, b) =>
        scoreComboSlotCandidate(b, slotRequest, query, rankingProfile) -
        scoreComboSlotCandidate(a, slotRequest, query, rankingProfile)
      )[0];

    if (!match) return null;
    usedIds.add(String(match.id));
    items.push(match);
    score += scoreComboSlotCandidate(match, slotRequest, query, rankingProfile);
  }

  const total = Number(items.reduce((sum, item) => sum + Number(item.price || 0), 0).toFixed(2));
  if (hasHardBudget(query) && total > Number(query.budget)) return null;

  return {
    food: items.find((item) => !isPureDrinkCandidate(item)) || items[0],
    drink: items.find((item) => isPureDrinkCandidate(item)) || null,
    items,
    total,
    score,
    matchMeta: {
      requestedSlots: slotRequests.map((slotRequest) => slotRequest.slot),
      exactFoodMatch: toArray(query.requestedFoods).every((slot) =>
        items.some((item) => includesAny(buildCandidateText(item), getFoodTerms([slot])))
      ),
      exactDrinkMatch: toArray(query.requestedDrinks)
        .filter((slot) => slot && slot !== 'drink')
        .every((slot) => items.some((item) => includesAny(buildCandidateText(item), getDrinkTerms([slot])))),
      missingRequestedDrink: null,
      fallbackDrinkType: null,
      totalBudgetFit: query.budget == null ? true : total <= Number(query.budget),
    },
  };
};

const hasSpecificRequestedEntity = (query = {}) =>
  Boolean(
    (query.requestedFoods || []).length ||
    (query.proteins || query.requestedProteins || []).length ||
    (query.requestedDrinks || []).filter((type) => type !== 'drink').length ||
    (query.requestedProteinTerms || []).length ||
    (query.requestedDrinkTerms || []).filter((term) => normalizeText(term) !== 'drink').length ||
    (query.requestedExactDishTerms || []).length
  );

const clearExactSurfaceTerms = (query = {}) => ({
  ...query,
  requestedExactDishTerms: [],
  requestedProteinTerms: [],
  requestedDrinkTerms: (query.requestedDrinkTerms || []).filter((term) => normalizeText(term) !== 'drink'),
});

const getRelaxedQuery = (query, stage) => {
  if (stage === 'relaxed_requested_term' || stage === 'relax_surface_term_keep_semantic_intent') {
    return {
      ...clearExactSurfaceTerms(query),
      dishTypes: query.preferenceProfile?.primaryNeed === 'steak_exact' ? ['steak', 'beef'] : query.dishTypes,
      requestedFoods: query.preferenceProfile?.primaryNeed === 'steak_exact' ? ['steak', 'beef'] : query.requestedFoods,
      requestedDishTerms: query.preferenceProfile?.primaryNeed === 'steak_exact' ? ['beef'] : query.requestedDishTerms,
      strictnessLevel: { ...query.strictnessLevel, dishType: 'soft' },
    };
  }

  if (stage === 'relax_cuisine_keep_meal_type') {
    return {
      ...clearExactSurfaceTerms(query),
      cuisines: [],
      cuisine: null,
      strictnessLevel: { ...query.strictnessLevel, cuisine: 'soft' },
    };
  }

  if (stage === 'relax_budget_keep_food_intent') {
    return {
      ...clearExactSurfaceTerms(query),
      budget: null,
      budgetDetails: null,
      budgetMentioned: false,
      budgetSource: null,
      cuisines: [],
      cuisine: null,
      strictnessLevel: {
        cuisine: 'soft',
        dishType: query.strictnessLevel?.dishType || 'none',
        drinkType: query.strictnessLevel?.drinkType || 'none',
        budget: 'soft',
      },
    };
  }

  if (stage === 'fallback_semantic_nearest_safe') {
    const hasSpecificEntity = hasSpecificRequestedEntity(query);
    return {
      ...clearExactSurfaceTerms(query),
      cuisines: hasSpecificEntity ? [] : query.cuisines,
      cuisine: hasSpecificEntity ? null : query.cuisine,
      budget: hasSpecificEntity ? null : query.budget,
      budgetDetails: hasSpecificEntity ? null : query.budgetDetails,
      budgetMentioned: hasSpecificEntity ? false : query.budgetMentioned,
      budgetSource: hasSpecificEntity ? null : query.budgetSource,
      dishTypes: query.preferenceProfile?.primaryNeed === 'japanese_lunch' ? (query.fallbackDishTerms?.length ? query.fallbackDishTerms : JAPANESE_MEAL_TYPES) : query.dishTypes,
      requestedFoods: query.preferenceProfile?.primaryNeed === 'japanese_lunch' ? (query.fallbackDishTerms?.length ? query.fallbackDishTerms : JAPANESE_MEAL_TYPES) : query.requestedFoods,
      strictnessLevel: { cuisine: 'none', dishType: 'soft', drinkType: query.strictnessLevel?.drinkType || 'none', budget: hasSpecificEntity ? 'soft' : query.strictnessLevel?.budget || 'none' },
    };
  }

  return query;
};

const passesHardConstraints = (document, query, stage = 'strict_all_constraints', rankingProfile = null) => {
  const metadata = document.metadata || {};
  const text = buildDocumentText(document);
  const requestedDishTypes = query.dishTypes || [];
  const requestedDrinks = query.requestedDrinks || [];

  if (violatesNegativeSlots(text, query)) return false;
  if (query.intent === 'food' && !isFoodLike(metadata)) return false;
  if (query.intent === 'drink' && !isDrinkLike(metadata)) return false;
  if (query.hard_constraints?.excludeAddon && metadata.isAddon) return false;
  if (query.hard_constraints?.excludeDrinkOnlyForFood && isDrinkLike(metadata) && !isFoodLike(metadata)) return false;
  if (query.requiresMainDish && (metadata.isAddon || (metadata.isSide && !metadata.isMainDish))) return false;

  const exactDishTerms = query.requestedExactDishTerms || [];
  const shouldRequireTitleExact = Boolean(
    rankingProfile?.hardRules?.requireTitleExactMatch &&
    exactDishTerms.length &&
    stage === 'strict_all_constraints' &&
    query.intent !== 'combo'
  );
  if (shouldRequireTitleExact && !hasTitleExactMatch(buildDocumentTitleText(document), exactDishTerms)) return false;

  if (query.preferenceProfile?.primaryNeed === 'light_food' && stage !== 'strict_all_constraints') {
    if (LIGHT_NEGATIVE_TERMS.some((term) => text.includes(term))) return false;
  }

  if (query.preferenceProfile?.primaryNeed === 'japanese_lunch') {
    if (isDrinkLike(metadata)) return false;
    if (stage !== 'strict_all_constraints' && isSnackOnly(metadata)) return false;
    if (stage !== 'strict_all_constraints' && JAPANESE_NEGATIVE_TERMS.some((term) => text.includes(term))) return false;
  }

  if (query.preferenceProfile?.primaryNeed === 'steak_exact' && stage !== 'strict_all_constraints') {
    if (!/(beef|steak)/.test(text)) return false;
    if (/(fries|dessert|drink|snack)/.test(text)) return false;
  }

  if (requestedDishTypes.length) {
    const directMatch = includesAny(text, getFoodTerms(requestedDishTypes));
    if (query.intent === 'combo') {
      if (!directMatch && !isDrinkLike(metadata)) return false;
    } else if (!directMatch) {
      return false;
    }
  }

  if (requestedDrinks.length) {
    const specificRequestedDrinks = requestedDrinks.filter((type) => type !== 'drink');
    if (query.intent === 'drink') {
      if (specificRequestedDrinks.length) {
        const drinkMatch = includesAny(text, getDrinkTerms(specificRequestedDrinks));
        if (!drinkMatch) return false;
      }
    } else if (query.intent === 'combo' && isDrinkLike(metadata) && specificRequestedDrinks.length) {
      const drinkMatch = includesAny(text, getDrinkTerms(specificRequestedDrinks));
      if (!drinkMatch) return false;
    }
  }

  if ((query.cuisines || []).length && stage === 'strict_all_constraints' && query.intent !== 'combo') {
    const cuisines = (metadata.cuisineTypes || []).map((item) => String(item).toLowerCase());
    const restaurantCuisines = (metadata.restaurantCuisineTypes || []).map((item) => String(item).toLowerCase());
    const hasCuisine = query.cuisines.some((cuisine) => cuisines.includes(cuisine) || restaurantCuisines.includes(cuisine));
    if (!hasCuisine) return false;
  }

  if ((query.requestedProteinTerms || []).length && stage === 'strict_all_constraints') {
    const hasExactProtein = includesAny(text, query.requestedProteinTerms);
    if (!hasExactProtein) return false;
  }

  if ((query.proteins || []).length && !(query.intent === 'combo' && isDrinkLike(metadata))) {
    const proteinTags = (metadata.proteinTags || []).map((item) => String(item).toLowerCase());
    const proteinTerms = getProteinTerms(query.proteins || []);
    const hasProtein = query.proteins.some((protein) => proteinTags.includes(String(protein).toLowerCase())) || includesAny(text, proteinTerms);
    if (!hasProtein && !(query.preferenceProfile?.primaryNeed === 'steak_exact' && stage !== 'strict_all_constraints')) return false;
  }

  if (hasHardBudget(query) && Number.isFinite(metadata.price) && metadata.price > query.budget && query.budgetScope !== 'total') return false;
  return true;
};

const selectByStage = (allMenuDocuments, query, rankingProfile = null) => {
  const stages = query.preferenceProfile?.primaryNeed === 'steak_exact'
    ? [
      'relaxed_requested_term',
      'relax_cuisine_keep_meal_type',
    ]
    : [
      'strict_all_constraints',
      'relaxed_requested_term',
      'relax_cuisine_keep_meal_type',
    ];
  if (hasSpecificRequestedEntity(query)) stages.push('relax_budget_keep_food_intent');
  stages.push('fallback_semantic_nearest_safe');

  for (const stage of stages) {
    const stageQuery = getRelaxedQuery(query, stage);
    const docs = allMenuDocuments.filter((document) => passesHardConstraints(document, stageQuery, stage, rankingProfile));
    if (docs.length) {
      return { docs, stage, stageQuery };
    }
  }

  return { docs: [], stage: 'none', stageQuery: query };
};

export const retrieveCandidates = async ({ dataset, latestUserMessage = '', messages = [], debug = false, userLocation = null, preferenceProfile = null, now = new Date(), timezone = 'Pacific/Auckland' } = {}) => {
  const parsedQuery = parseConversationQuery({ latestMessage: latestUserMessage, messages, dataset });
  const mergedPreferenceProfile = {
    ...(parsedQuery.preferenceProfile || {}),
    ...(preferenceProfile || {}),
  };
  const profileBudget = Number(mergedPreferenceProfile.defaultBudget);
  const hasProfileBudget = Number.isFinite(profileBudget) && profileBudget > 0;
  const query = {
    ...parsedQuery,
    budget: parsedQuery.budget ?? (hasProfileBudget ? profileBudget : null),
    budgetSource: parsedQuery.budgetMentioned ? 'user' : hasProfileBudget ? 'profile' : null,
    preferenceProfile: mergedPreferenceProfile,
  };
  const allowProvisionalRecommendation =
    query.shouldClarify &&
    query.clarificationMode === 'missing_drink_type' &&
    (query.requestedFoods || []).length > 0;

  if (query.shouldClarify && !allowProvisionalRecommendation) {
    return {
      query,
      topMenuCandidates: [],
      comboCandidate: null,
      topRestaurantCandidates: [],
      supportingChunks: [],
      candidateScores: [],
      activeConstraintMode: 'clarification_gate',
      retrievalNotes: ['clarification_gate'],
      debug: debug ? {
        parsedQuery: query,
        ragStatus: getRagIndexState(),
        persistedStatus: await readPersistedRagStatus(),
        activeConstraintMode: 'clarification_gate',
      } : undefined,
    };
  }

  const ragIndex = await ensureRagIndex({ dataset });
  const openingTimeContext = { now, timezone };
  const allDocuments = ragIndex.docs || [];
  const explicitDrinkRequest = query.intent === 'drink' && (query.requestedDrinks || []).some((type) => type && type !== 'drink');
  const allMenuDocuments = allDocuments.filter((document) => {
    if (document.type !== 'menu_item') return false;
    if (!isOpenMenuDocument(document, dataset, openingTimeContext)) return false;
    const item = {
      ...(document.source || {}),
      ...(document.metadata || {}),
      menuName: document.metadata?.menuName,
    };
    return !isAddonRecommendationItem(item) || (explicitDrinkRequest && isDrinkLike(document.metadata || {}));
  });
  const restaurantDocuments = allDocuments.filter((document) => document.type === 'restaurant');
  const retrievalQuery = allowProvisionalRecommendation
    ? {
      ...query,
      shouldClarify: false,
      shouldRecommend: true,
      intent: 'food',
      isComboRequest: false,
      requestedDrinks: [],
      dishTypes: query.requestedFoods || [],
      requestedDishTerms: query.requestedFoods || [],
    }
    : query;

  const rankingProfile = buildDynamicRankingProfile(retrievalQuery);
  const { docs: menuItemDocuments, stage: selectedConstraintMode, stageQuery } = selectByStage(allMenuDocuments, retrievalQuery, rankingProfile);
  const selectionQuery = selectedConstraintMode === 'strict_all_constraints' ? retrievalQuery : stageQuery;
  const activeConstraintMode = allowProvisionalRecommendation
    ? `clarification_with_provisional:${selectedConstraintMode}`
    : selectedConstraintMode;
  const retrievalNotes = [`constraint_mode:${activeConstraintMode}`, `menu_candidates:${menuItemDocuments.length}`, `primary_need:${query.preferenceProfile?.primaryNeed || 'general'}`, `ranking_profile:${rankingProfile.mode}`];

  const documentLookup = buildDocumentLookup(allDocuments);
  const queryEmbedding = generateEmbedding(query.raw);

  const keywordResults = menuItemDocuments
    .map((document) => ({ documentId: document.id, score: keywordScore(document.content, query.keywords) + titleKeywordScore(document, query.keywords), document }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 16);

  const vectorResults = toRankedEntries(
    ragIndex.documentStore.query({
      embedding: queryEmbedding,
      topK: 30,
      filter: (entry) => entry.type === 'menu_item' && menuItemDocuments.some((doc) => doc.id === entry.documentId),
    }),
    documentLookup
  ).slice(0, 16);

  const semanticResults = menuItemDocuments
    .map((document) => ({ documentId: document.id, score: semanticScore(document, stageQuery, rankingProfile), document }))
    .filter((entry) => entry.score > -8)
    .sort((a, b) => b.score - a.score)
    .slice(0, 16);

  const chunkResults = ragIndex.chunkStore.query({
    embedding: queryEmbedding,
    topK: 24,
    filter: (entry) => {
      if (entry.type === 'restaurant') return true;
      return menuItemDocuments.some((doc) => doc.id === entry.documentId || doc.id === `menu:${entry.metadata?.menuId}`);
    },
  }).map((entry) => ({ ...entry, chunk: entry.chunk })).slice(0, 16);

  const fusedMenuResults = fuseRetrievalScores({
    groups: {
      keyword: keywordResults,
      vector: vectorResults,
      semantic: semanticResults,
      chunk: chunkResults.filter((entry) => entry.chunk?.metadata?.menuId).map((entry) => ({ documentId: `menu:${entry.chunk.metadata.menuId}`, score: entry.score, document: documentLookup.get(`menu:${entry.chunk.metadata.menuId}`) })),
      business: menuItemDocuments.map((document) => ({ documentId: document.id, score: businessRuleBonus(document, retrievalQuery), document })),
    },
    weights: getFusionWeights(rankingProfile.fusionWeights),
  }).slice(0, 16);

  const enrichedCandidates = fusedMenuResults
    .map((entry) => {
      const rawCandidate = toCandidateFromDocument(entry.document, entry.totalScore);
      const candidate = rawCandidate ? mergeLiveOpeningStatus(rawCandidate, dataset, openingTimeContext) : null;
      const restaurant = candidate ? dataset.restaurantById?.get(String(candidate.restaurantId)) : null;

      return candidate
        ? attachDistanceInfo(
            {
              ...candidate,
              scoreBreakdown: entry.breakdown,
            },
            { userLocation, restaurant: restaurant || candidate }
          )
        : null;
    })
    .filter(Boolean)
    .map((candidate) => attachArrivalSafety(candidate, retrievalQuery, openingTimeContext))
    .filter((candidate) => isSafeRecommendationCandidate(candidate, retrievalQuery, openingTimeContext))
    .filter((candidate) => !isAddonRecommendationItem(candidate));

  let candidatePool = [...enrichedCandidates];
  if (query.intent === 'combo') {
    const hasFood = candidatePool.some((item) => !item.isDrink);
    const hasDrink = candidatePool.some((item) => item.isDrink);

    if (!hasFood || !hasDrink) {
      const semanticBoosted = menuItemDocuments
        .map((document) => toCandidateFromDocument(document, semanticScore(document, stageQuery, rankingProfile)))
        .filter(Boolean)
        .map((candidate) => mergeLiveOpeningStatus(candidate, dataset, openingTimeContext))
        .filter(isOpenRecommendationCandidate)
        .sort((a, b) => Number(b.score || 0) - Number(a.score || 0))
        .slice(0, 120);
      const byId = new Map(candidatePool.map((item) => [String(item.id), item]));
      semanticBoosted.forEach((item) => {
        if (!byId.has(String(item.id))) {
          const restaurant = dataset.restaurantById?.get(String(item.restaurantId));
          byId.set(String(item.id), attachArrivalSafety(attachDistanceInfo(item, { userLocation, restaurant: restaurant || item }), retrievalQuery, openingTimeContext));
        }
      });
      candidatePool = [...byId.values()];
    }
  }

  candidatePool = candidatePool.filter((candidate) => isSafeRecommendationCandidate(candidate, retrievalQuery, openingTimeContext));

  const rerankedFoodCandidates = [...candidatePool].sort((a, b) => scoreFoodCandidate(b, selectionQuery, rankingProfile) - scoreFoodCandidate(a, selectionQuery, rankingProfile));
  const rerankedDrinkCandidates = [...candidatePool].sort((a, b) => scoreDrinkCandidate(b, selectionQuery) - scoreDrinkCandidate(a, selectionQuery));
  const requestedComboSlotCount = buildComboSlotRequests(selectionQuery).length;
  const comboCandidate = buildRequestedBundleComboCandidate(candidatePool, selectionQuery, rankingProfile)
    || (requestedComboSlotCount >= 2
      ? null
      : buildComboCandidate(rerankedFoodCandidates, rerankedDrinkCandidates, selectionQuery, rankingProfile)
        || buildFallbackComboCandidate(rerankedFoodCandidates, rerankedDrinkCandidates, selectionQuery, rankingProfile));

  let topMenuCandidates = [];
  if (query.intent === 'drink') topMenuCandidates = rerankedDrinkCandidates.filter((item) => item.isDrink && isPureDrinkCandidate(item) && !isComboMealCandidate(item));
  else if (query.intent === 'food') topMenuCandidates = rerankedFoodCandidates.filter((item) => !isPureDrinkCandidate(item));
  else if (query.intent === 'combo') topMenuCandidates = rerankedFoodCandidates.filter((item) => !isPureDrinkCandidate(item));
  else topMenuCandidates = rerankedFoodCandidates;

  topMenuCandidates = dedupeCandidates(topMenuCandidates)
    .filter((item) => !isAddonRecommendationItem(item))
    .filter(hasValidCandidatePrice)
    .slice(0, 5);

  const topRestaurantCandidates = restaurantDocuments
    .map((document) => ({
      source: document.source,
      score: keywordScore(document.content, query.keywords) + ((query.cuisines || []).some((item) => (document.metadata?.derivedCuisineTypes || []).includes(item)) ? 2 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => ({ id: String(entry.source._id), name: entry.source.name, score: Number((entry.score || 0).toFixed(4)), mapUrl: entry.source.location?.googleMapsUrl || null }));

  const supportingChunks = chunkResults.slice(0, 8).map((entry) => ({ id: entry.documentId, score: Number(entry.score.toFixed(4)), content: entry.content, metadata: entry.metadata }));

  return {
    query,
    topMenuCandidates,
    comboCandidate,
    topRestaurantCandidates,
    supportingChunks,
    candidateScores: topMenuCandidates.map((item) => ({ menuId: String(item.id), score: item.score, scoreBreakdown: item.scoreBreakdown || null })),
    activeConstraintMode,
    retrievalNotes,
    debug: debug ? {
      parsedQuery: query,
      ragStatus: getRagIndexState(),
      persistedStatus: await readPersistedRagStatus(),
      activeConstraintMode,
      rankingProfile,
      keywordResults: keywordResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)) })),
      vectorResults: vectorResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)) })),
      semanticResults: semanticResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)) })),
      finalCandidates: topMenuCandidates.map((item) => ({ id: item.id, name: item.name, score: Number(item.score.toFixed(4)), primaryDishType: item.primaryDishType, proteinTags: item.proteinTags, dishTypes: item.dishTypes, isAddon: item.isAddon, isDrink: item.isDrink, isOpenNow: item.isOpenNow, closesTodayAt: item.closesTodayAt, openingStatus: item.openingStatus, distanceMinutes: item.distanceMinutes, distanceSource: item.distanceSource })),
      comboCandidate: comboCandidate ? {
        food: comboCandidate.food?.name || null,
        drink: comboCandidate.drink?.name || null,
        items: (comboCandidate.items || []).map((item) => item.name),
        total: Number(comboCandidate.total.toFixed(2)),
        score: Number(comboCandidate.score.toFixed(4)),
        matchMeta: comboCandidate.matchMeta,
      } : null,
    } : undefined,
  };
};

export const getRagStatus = async () => readPersistedRagStatus();

export const reindexRagForDataset = async ({ dataset, logger = console } = {}) => {
  await ensureRagIndex({ dataset, forceReindex: true, logger });
  return getRagIndexState();
};
