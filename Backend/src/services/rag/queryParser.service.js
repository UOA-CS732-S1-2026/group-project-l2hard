import { classifyTurnBehavior, shouldIgnorePreviousContext } from './behaviorClassifier.service.js';
import {
  detectComboIntent,
  extractNegativeSlots,
  matchCuisines,
  matchDrinks,
  matchFoodBases,
  matchModifiers,
  matchProteins,
  matchProteinTerms,
  matchDrinkTerms,
  matchFoodTerms,
  normalizeForSlotMatching,
} from './slotMatcher.service.js';

const STOP_WORDS = new Set([
  'i', 'me', 'my', 'want', 'would', 'like', 'to', 'eat', 'have', 'get', 'give', 'show',
  'need', 'some', 'a', 'an', 'the', 'for', 'with', 'and', 'or', 'please', 'hi', 'hello',
  'hey', 'suggestion', 'suggest', 'recommend', 'recommendation', 'recommendations',
  'do', 'you', 'any', 'can', 'could', 'something', 'im', 'i\'m', 'am', 'just', 'only',
  'maybe', 'about', 'around', 'wanting', 'looking', 'craving', 'under', 'in', 'total'
]);

const DRINK_TYPES = new Set(['bubble_tea', 'smoothie', 'coffee', 'tea', 'drink', 'juice', 'yogurt_drink', 'lassi', 'soda', 'lemonade']);
const GENERIC_DRINK_TYPES = new Set(['drink']);
const SIDE_LIKE_TYPES = new Set(['fries', 'dessert', 'bun', 'dumpling', 'corn', 'snack', 'side']);
const HEAVY_TYPES = new Set(['hotpot', 'buffet', 'burger', 'fries', 'pasta', 'pizza', 'kebab']);
const LIGHT_TYPES = new Set(['salad', 'wrap', 'soup', 'smoothie', 'tea']);
const JAPANESE_FALLBACK_TYPES = ['sushi', 'bento', 'rice', 'noodles', 'soup'];

const TYPE_SYNONYMS = {
  burger: ['burger', 'hamburger', 'cheeseburger'],
  noodles: ['noodle', 'noodles', 'ramen', 'udon', 'soba', 'pho', 'vermicelli'],
  rice: ['rice', 'rice bowl', 'donburi', 'bowl'],
  salad: ['salad', 'greens', 'healthy bowl'],
  sushi: ['sushi', 'maki', 'nigiri', 'roll'],
  wrap: ['wrap'],
  sandwich: ['sandwich', 'toastie'],
  pizza: ['pizza', 'slice'],
  soup: ['soup', 'broth', 'miso soup'],
  bento: ['bento', 'bento box'],
  dumpling: ['dumpling', 'dumplings', 'wonton'],
  bun: ['bun', 'bao'],
  fries: ['fries', 'chips', 'french fries', 'hot chips'],
  dessert: ['dessert', 'cake', 'pastry', 'ice cream', 'pudding'],
  bubble_tea: ['bubble tea', 'milk tea', 'boba', 'boba tea', 'pearl milk tea'],
  tea: ['tea', 'green tea', 'black tea', 'iced tea', 'hot tea', 'lemon tea', 'oolong tea'],
  coffee: ['coffee', 'latte', 'flat white', 'espresso', 'cappuccino', 'americano', 'iced coffee'],
  smoothie: ['smoothie', 'smoothies', 'juice blend'],
  juice: ['juice', 'orange juice', 'apple juice'],
  yogurt_drink: ['yogurt drink', 'yogurt'],
  lassi: ['lassi', 'mango lassi'],
  soda: ['soda', 'softdrink', 'soft drink', 'softdrinks', 'soft drinks', 'coke', 'coca cola', 'coca-cola', 'sprite'],
  lemonade: ['lemonade', 'lemon soda', 'lemon drink'],
  steak: ['steak'],
  kebab: ['kebab', 'skewer', 'skewers'],
  hotpot: ['hotpot', 'hot pot'],
  buffet: ['buffet'],
};

const CUISINE_SYNONYMS = {
  japanese: ['japanese', 'japan'],
  korean: ['korean', 'korea'],
  chinese: ['chinese', 'china'],
  thai: ['thai'],
  vietnamese: ['vietnamese', 'viet'],
  malaysian: ['malaysian', 'malay'],
  indian: ['indian'],
  western: ['western'],
  mexican: ['mexican'],
  italian: ['italian'],
};

const MODIFIER_SYNONYMS = {
  light: ['light', 'fresh', 'refreshing', 'not heavy', 'easy to eat'],
  healthy: ['healthy', 'clean eating', 'diet friendly'],
  cheap: ['cheap', 'low budget', 'budget'],
  spicy: ['spicy', 'chilli', 'chili'],
  sweet: ['sweet', 'dessert like'],
  vegetarian: ['vegetarian', 'veggie', 'vege', 'plant based', 'plant-based'],
  filling: ['filling', 'heavy', 'big meal', 'full meal'],
};

const BROAD_CATEGORY_SYNONYMS = {
  drink: ['drink', 'drinks', 'beverage', 'beverages'],
  meal: ['meal', 'main', 'main dish', 'lunch', 'dinner', 'food'],
};

const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[$,]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenize = (value = '') => normalizeText(value).split(/\s+/).filter(Boolean);
const unique = (items = []) => [...new Set(items.filter(Boolean))];
const humanizeType = (value = '') => String(value || '').replace(/_/g, ' ');
const canonicalizeType = (value = '') => String(value || '').trim().toLowerCase().replace(/\s+/g, '_');
const hasTotalBudgetLanguage = (value = '') => /\b(in total|total|altogether|all up|for both|combined|together)\b/i.test(String(value || ''));
const includesPhrase = (text = '', phrase = '') => {
  const normalizedText = ` ${normalizeText(text)} `;
  const normalizedPhrase = ` ${normalizeText(phrase)} `;
  return normalizedText.includes(normalizedPhrase);
};

const BROAD_DISH_TERMS = new Set([
  'food', 'meal', 'main', 'main dish', 'lunch', 'dinner',
  'noodle', 'noodles', 'rice', 'rice bowl', 'bowl', 'soup', 'dessert', 'snack',
  'drink', 'drinks', 'beverage', 'beverages',
]);

const SPECIFIC_DISH_ALIASES = unique([
  ...Object.values(TYPE_SYNONYMS).flat(),
  'ramen', 'udon', 'soba', 'pho', 'vermicelli', 'burger', 'hamburger', 'cheeseburger',
  'bento', 'sushi', 'maki', 'nigiri', 'pasta', 'carbonara', 'bolognese', 'pizza',
  'tiramisu', 'fried chicken', 'pork belly', 'bbq pork', 'teriyaki pork', 'teriyaki chicken',
]).filter((term) => !BROAD_DISH_TERMS.has(normalizeText(term)));

const extractExactDishTerms = (normalizedTextValue = '', menuSlots = {}) => {
  const foodSurfaceTerms = matchFoodTerms(normalizedTextValue)
    .filter((term) => !BROAD_DISH_TERMS.has(normalizeText(term)));
  const synonymSurfaceTerms = SPECIFIC_DISH_ALIASES
    .filter((alias) => includesPhrase(normalizedTextValue, alias));

  return unique([...foodSurfaceTerms, ...synonymSurfaceTerms])
    .map((term) => normalizeText(term).replace(/\s+/g, ' '))
    .filter((term) => term && !(menuSlots.excludedFoods || []).includes(term));
};

const extractWalkingTimeDetails = (text = '') => {
  const patterns = [
    /\b(?:within|under|less than|up to|in)\s*(\d{1,2})\s*(?:min|mins|minute|minutes)\s*(?:walk|walking)?\b/i,
    /\b(\d{1,2})\s*(?:min|mins|minute|minutes)\s*(?:walk|walking|away)\b/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return { amount: Number(match[1]), raw: match[0] };
  }

  return null;
};

const hasNearbyLanguage = (text = '') => /\b(near me|nearby|close by|close to me|closest|nearest|around me)\b/i.test(String(text || ''));

const extractBudgetDetails = (text = '') => {
  const patterns = [
    { regex: /\b(?:under|below|less than|within)\s*\$?\s*(\d+(?:\.\d+)?)\b/i, operator: 'under' },
    { regex: /\b(?:max(?:imum)?|no more than|up to)\s*\$?\s*(\d+(?:\.\d+)?)\b/i, operator: 'max' },
    { regex: /\b(?:around|about)\s*\$?\s*(\d+(?:\.\d+)?)\b/i, operator: 'around' },
    { regex: /\b(?:budget(?: is)?|have|only have|can spend)\s*\$?\s*(\d+(?:\.\d+)?)\b/i, operator: 'exact' },
    { regex: /\b(?:total budget|budget total)\s*\$?\s*(\d+(?:\.\d+)?)\b/i, operator: 'exact_total' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:in total|total|altogether|all up)\b/i, operator: 'exact_total' },
    { regex: /^\s*(\d+(?:\.\d+)?)(?=\s|$)/i, operator: 'exact' },
    { regex: /\$\s*(\d+(?:\.\d+)?)\b/i, operator: 'exact' },
    { regex: /\b(\d+(?:\.\d+)?)\s*(?:dollars|dollar|bucks|nzd)\b/i, operator: 'exact' },
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern.regex);
    if (match) {
      return { amount: Number(match[1]), operator: pattern.operator, raw: match[0] };
    }
  }
  return null;
};

const buildTypeLexicon = (dataset = {}) => {
  const items = Array.isArray(dataset?.availableMenuItems) ? dataset.availableMenuItems : [];
  const aliasesByType = new Map();
  const counts = new Map();

  items.forEach((item) => {
    const types = unique([
      item.primaryDishType,
      ...(Array.isArray(item.dishTypes) ? item.dishTypes : []),
      item.normalizedCategory,
    ].map((value) => canonicalizeType(value)).filter(Boolean));

    types.forEach((type) => {
      counts.set(type, (counts.get(type) || 0) + 1);
      const aliases = unique([
        humanizeType(type),
        type,
        ...(TYPE_SYNONYMS[type] || []),
      ].map((value) => normalizeText(value)).filter(Boolean));
      aliasesByType.set(type, unique([...(aliasesByType.get(type) || []), ...aliases]));
    });
  });

  Object.entries(TYPE_SYNONYMS).forEach(([type, aliases]) => {
    aliasesByType.set(type, unique([...(aliasesByType.get(type) || []), humanizeType(type), ...aliases].map(normalizeText)));
  });

  const allTypes = [...aliasesByType.keys()];
  const commonFoodTypes = allTypes.filter((type) => !DRINK_TYPES.has(type)).sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0));
  const commonDrinkTypes = allTypes.filter((type) => DRINK_TYPES.has(type)).sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0));

  return { aliasesByType, commonFoodTypes, commonDrinkTypes, specificTypes: allTypes };
};

const detectFromSynonymMap = (normalizedTextValue = '', map = {}) =>
  unique(
    Object.entries(map)
      .filter(([, aliases]) => aliases.some((alias) => includesPhrase(normalizedTextValue, alias)))
      .map(([key]) => key)
  );

const detectCanonicalTypes = (normalizedTextValue = '', lexicon) => {
  const matches = [];
  for (const [type, aliases] of lexicon.aliasesByType.entries()) {
    aliases.forEach((alias) => {
      if (includesPhrase(normalizedTextValue, alias)) {
        matches.push({ type, length: alias.length });
      }
    });
  }
  return unique(matches.sort((a, b) => b.length - a.length).map((item) => item.type));
};

const buildGenericOptions = (lexicon) => unique([...lexicon.commonFoodTypes, ...lexicon.commonDrinkTypes]).slice(0, 5).map(humanizeType);

const isGenericMessage = (value = '') => {
  const normalized = normalizeText(value);
  return !normalized || ['hi', 'hello', 'hey', 'recommend', 'recommendations', 'suggest', 'what do you recommend'].includes(normalized);
};

const isGreetingOnly = (value = '') => ['hi', 'hello', 'hey', 'hi there', 'hello there', 'hey there', 'good morning', 'good afternoon', 'good evening'].includes(normalizeText(value));

const parseMenuSlots = (raw = '') => {
  const normalized = normalizeForSlotMatching(raw);
  const excluded = extractNegativeSlots(normalized);

  return {
    requestedFoods: matchFoodBases(normalized),
    requestedDrinks: matchDrinks(normalized),
    requestedProteins: matchProteins(normalized),
    requestedProteinTerms: matchProteinTerms(normalized),
    requestedDrinkTerms: matchDrinkTerms(normalized),
    requestedCuisines: matchCuisines(normalized),
    requestedModifiers: matchModifiers(normalized),
    excludedFoods: excluded.foods,
    excludedDrinks: excluded.drinks,
    excludedProteins: excluded.proteins,
    excludedModifiers: excluded.modifiers,
    isComboRequest: detectComboIntent(normalized),
  };
};

const parseSlots = (raw = '', dataset) => {
  const normalized = normalizeText(raw);
  const lexicon = buildTypeLexicon(dataset);
  const menuSlots = parseMenuSlots(raw);
  const cuisines = unique([...detectFromSynonymMap(normalized, CUISINE_SYNONYMS), ...menuSlots.requestedCuisines]);
  const modifiers = unique([...detectFromSynonymMap(normalized, MODIFIER_SYNONYMS), ...menuSlots.requestedModifiers]);
  const broadCategories = detectFromSynonymMap(normalized, BROAD_CATEGORY_SYNONYMS);
  const resolvedTypes = detectCanonicalTypes(normalized, lexicon);
  const requestedDrinks = unique([...resolvedTypes.filter((type) => DRINK_TYPES.has(type)), ...menuSlots.requestedDrinks]);
  const proteins = unique([
    ...menuSlots.requestedProteins,
    /\bbeef\b/i.test(raw) ? 'beef' : null,
    /\bchicken\b/i.test(raw) ? 'chicken' : null,
    /\bpork\b/i.test(raw) ? 'pork' : null,
    /\blamb\b/i.test(raw) ? 'lamb' : null,
    /\btofu\b/i.test(raw) ? 'tofu' : null,
    /\bsalmon\b/i.test(raw) ? 'seafood' : null,
    /\b(seafood|fish|shrimp|prawn|prawns|squid|tuna)\b/i.test(raw) ? 'seafood' : null,
    /\beggs?\b|\bomelette\b/i.test(raw) ? 'egg' : null,
    /\bvegan\b/i.test(raw) ? 'vegan' : null,
  ]).filter((protein) => !menuSlots.excludedProteins.includes(protein));
  const proteinSet = new Set(proteins);
  const requestedFoods = unique([
    ...resolvedTypes.filter((type) => !DRINK_TYPES.has(type) && !proteinSet.has(type)),
    ...menuSlots.requestedFoods,
  ]);

  const safeRequestedFoods = requestedFoods.filter((food) => !menuSlots.excludedFoods.includes(food));
  const safeRequestedDrinks = requestedDrinks.filter((drink) => !menuSlots.excludedDrinks.includes(drink));
  const requestedProteinTerms = menuSlots.requestedProteinTerms;
  const requestedDrinkTerms = menuSlots.requestedDrinkTerms.filter((term) => normalizeText(term) !== 'drink');
  const requestedExactDishTerms = extractExactDishTerms(normalized, menuSlots);

  if (includesPhrase(normalized, 'light')) modifiers.push('light');
  if (includesPhrase(normalized, 'cheap')) modifiers.push('cheap');

  return {
    normalized,
    lexicon,
    cuisines,
    modifiers: unique(modifiers),
    broadCategories,
    resolvedTypes: unique([...resolvedTypes, ...safeRequestedFoods, ...safeRequestedDrinks]),
    requestedFoods: safeRequestedFoods,
    requestedDrinks: safeRequestedDrinks,
    proteins,
    requestedProteins: proteins,
    requestedExactDishTerms,
    requestedProteinTerms,
    requestedDrinkTerms,
    requestedIngredientTerms: unique([...requestedProteinTerms, ...requestedDrinkTerms]),
    excludedFoods: menuSlots.excludedFoods,
    excludedDrinks: menuSlots.excludedDrinks,
    excludedProteins: menuSlots.excludedProteins,
    excludedModifiers: menuSlots.excludedModifiers,
    isComboRequest: menuSlots.isComboRequest,
  };
};

const resolveIntent = ({ requestedFoods = [], requestedDrinks = [], proteins = [], broadCategories = [], cuisines = [], modifiers = [], comboRequested = false, budgetMentioned = false, raw = '' } = {}) => {
  if (comboRequested && (requestedFoods.length || proteins.length) && requestedDrinks.length) return 'combo';
  if (isGreetingOnly(raw) && !budgetMentioned && !requestedFoods.length && !requestedDrinks.length) return 'greeting';
  if (requestedDrinks.length && !requestedFoods.length) return 'drink';
  if (requestedFoods.length) return 'food';
  if (broadCategories.includes('drink')) return 'drink';
  if (broadCategories.includes('meal') || cuisines.length || modifiers.length) return 'food';
  return 'general';
};

const buildPreferenceProfile = ({ requestedFoods = [], requestedDrinks = [], cuisines = [], modifiers = [], proteins = [], intent = 'general', raw = '' } = {}) => {
  const positiveSignals = [];
  const negativeSignals = [];
  const mustNotInclude = [];
  let primaryNeed = 'general';
  let fallbackStrategy = 'safe_nearest';

  if (modifiers.includes('light')) {
    primaryNeed = 'light_food';
    positiveSignals.push(...LIGHT_TYPES);
    negativeSignals.push(...HEAVY_TYPES, 'dessert', 'bubble_tea');
    fallbackStrategy = 'strict_light_then_safe_light';
  }

  if (intent === 'drink' && modifiers.includes('cheap')) {
    primaryNeed = 'cheap_drink';
    positiveSignals.push('drink', 'tea', 'coffee', 'juice', 'smoothie');
    fallbackStrategy = 'cheap_drink_first';
  }

  if (cuisines.includes('japanese')) {
    primaryNeed = 'japanese_lunch';
    positiveSignals.push(...JAPANESE_FALLBACK_TYPES);
    negativeSignals.push('burger', 'dessert', 'fries', 'bun', 'corn');
    fallbackStrategy = 'strict_cuisine_then_meal_type';
    mustNotInclude.push('drink_only', 'dessert_only', 'snack_only');
  }

  if (requestedFoods.includes('steak')) {
    primaryNeed = 'steak_exact';
    positiveSignals.push('steak', 'beef');
    negativeSignals.push('drink', 'dessert');
    fallbackStrategy = 'exact_steak_then_beef_main';
  }

  if (requestedDrinks.includes('lemon_tea') || includesPhrase(raw, 'lemon tea')) {
    primaryNeed = intent === 'combo' ? 'combo_with_lemon_tea' : 'lemon_tea';
    positiveSignals.push('lemon tea', 'tea', 'iced tea', 'citrus tea');
    negativeSignals.push('bubble tea');
    mustNotInclude.push('bubble_tea_if_corrected');
  }

  if (proteins.length) positiveSignals.push(...proteins);
  if (modifiers.includes('vegetarian')) {
    positiveSignals.push('vegetarian', 'vegan', 'tofu', 'veggie', 'falafel');
    negativeSignals.push('beef', 'pork', 'chicken', 'seafood');
  }
  positiveSignals.push(...requestedFoods, ...requestedDrinks, ...cuisines);

  return {
    primaryNeed,
    positiveSignals: unique(positiveSignals),
    negativeSignals: unique(negativeSignals),
    fallbackStrategy,
    mustNotInclude: unique(mustNotInclude),
  };
};

const buildStrictnessLevel = ({ cuisines = [], requestedFoods = [], requestedDrinks = [], budgetMentioned = false } = {}) => ({
  cuisine: cuisines.length ? 'hard' : 'none',
  dishType: requestedFoods.length ? 'hard' : 'none',
  drinkType: requestedDrinks.length ? 'hard' : 'none',
  budget: budgetMentioned ? 'hard' : 'none',
});

export const buildConversationContext = (messages = []) =>
  messages
    .filter((message) => message?.role === 'user' && typeof message?.content === 'string')
    .map((message) => String(message.content || '').trim())
    .filter((content) => content && !isGenericMessage(content))
    .slice(-8)
    .join(' ');

const mergeQueryState = ({ contextQuery, baseQuery, latestMessage = '', behaviorType = 'explicit_request' }) => {
  const correctionText = normalizeText(latestMessage);
  let requestedFoods = unique([...(contextQuery.requestedFoods || []), ...(baseQuery.requestedFoods || [])]);
  let requestedDrinks = unique([...(contextQuery.requestedDrinks || []), ...(baseQuery.requestedDrinks || [])]);
  let requestedDishTerms = unique([...(contextQuery.requestedDishTerms || []), ...(baseQuery.requestedDishTerms || [])]);
  const requestedExactDishTerms = unique([...(contextQuery.requestedExactDishTerms || []), ...(baseQuery.requestedExactDishTerms || [])]);
  const requestedProteinTerms = unique([...(contextQuery.requestedProteinTerms || []), ...(baseQuery.requestedProteinTerms || [])]);
  const requestedDrinkTerms = unique([...(contextQuery.requestedDrinkTerms || []), ...(baseQuery.requestedDrinkTerms || [])]);
  const requestedIngredientTerms = unique([...(contextQuery.requestedIngredientTerms || []), ...(baseQuery.requestedIngredientTerms || [])]);
  const excludedFoods = unique([...(contextQuery.excludedFoods || []), ...(baseQuery.excludedFoods || [])]);
  const excludedDrinks = unique([...(contextQuery.excludedDrinks || []), ...(baseQuery.excludedDrinks || [])]);
  const excludedProteins = unique([...(contextQuery.excludedProteins || []), ...(baseQuery.excludedProteins || [])]);
  const excludedModifiers = unique([...(contextQuery.excludedModifiers || []), ...(baseQuery.excludedModifiers || [])]);
  const removedDrinks = [];
  const addedDrinks = [];

  if (behaviorType === 'correction_request') {
    if (includesPhrase(correctionText, 'not bubble tea') || includesPhrase(correctionText, 'no bubble tea')) {
      requestedDrinks = requestedDrinks.filter((type) => type !== 'bubble_tea');
      removedDrinks.push('bubble_tea');
    }
    if (includesPhrase(correctionText, 'lemon tea')) {
      requestedDrinks = unique([...requestedDrinks.filter((type) => type !== 'bubble_tea'), 'tea']);
      if (!requestedDishTerms.includes('tea')) requestedDishTerms.push('tea');
      if (!requestedDishTerms.includes('lemon_tea')) requestedDishTerms.push('lemon_tea');
      addedDrinks.push('lemon_tea');
    }
    if (/\bwithout\s+drink\b/i.test(latestMessage) || /\bno\s+drink\b/i.test(latestMessage)) {
      requestedDrinks = [];
    }
  }

  const budgetDetails = baseQuery.budgetMentioned ? baseQuery.budgetDetails : contextQuery.budgetDetails;
  const walkingTimeDetails = baseQuery.walkingTimeDetails || contextQuery.walkingTimeDetails || null;
  const maxWalkingMinutes = walkingTimeDetails?.amount ?? null;
  const wantsNearby = Boolean(baseQuery.wantsNearby || contextQuery.wantsNearby || maxWalkingMinutes !== null);
  const budgetMentioned = Boolean(budgetDetails?.amount || budgetDetails?.amount === 0);
  const budget = budgetMentioned ? Number(budgetDetails.amount) : null;
  const combinedRaw = [contextQuery.raw, latestMessage].filter(Boolean).join(' ');
  const comboRequested = Boolean(
    baseQuery.isComboRequest ||
    contextQuery.isComboRequest ||
    (requestedFoods.length > 0 && requestedDrinks.length > 0)
  );
  const specificRequestedDrinks = requestedDrinks.filter((type) => !GENERIC_DRINK_TYPES.has(type));
  const explicitTotalBudget = budgetDetails?.operator === 'exact_total' || hasTotalBudgetLanguage(combinedRaw);
  const budgetScope = explicitTotalBudget || comboRequested ? 'total' : 'item';
  const cuisines = unique([...(contextQuery.cuisines || []), ...(baseQuery.cuisines || [])]);
  const modifiers = unique([...(contextQuery.modifiers || []), ...(baseQuery.modifiers || [])]);
  const proteins = unique([...(contextQuery.proteins || []), ...(baseQuery.proteins || [])]);
  const broadCategories = unique([...(contextQuery.broadCategories || []), ...(baseQuery.broadCategories || [])]);
  const intent = resolveIntent({ requestedFoods, requestedDrinks, proteins, broadCategories, cuisines, modifiers, comboRequested, budgetMentioned, raw: latestMessage });
  const needsDrinkTypeForCombo = comboRequested && requestedFoods.length > 0 && specificRequestedDrinks.length === 0;
  const needsFoodTypeForCombo = comboRequested && requestedDrinks.length > 0 && requestedFoods.length === 0 && proteins.length === 0;
  const hasMeaningfulSignal = requestedFoods.length || requestedDrinks.length || cuisines.length || modifiers.length || proteins.length || excludedFoods.length || excludedDrinks.length || excludedProteins.length || excludedModifiers.length || budgetMentioned || comboRequested;

  let clarificationMode = null;
  if (intent === 'greeting') clarificationMode = 'greeting';
  else if (!budgetMentioned && hasMeaningfulSignal) clarificationMode = 'missing_budget';
  else if (needsDrinkTypeForCombo) clarificationMode = 'missing_drink_type';
  else if (needsFoodTypeForCombo) clarificationMode = 'missing_food_type';
  else if (!hasMeaningfulSignal) clarificationMode = behaviorType === 'exploratory_comparison' ? 'comparison_followup' : 'missing_both';

  const preferenceProfile = buildPreferenceProfile({ requestedFoods, requestedDrinks, cuisines, modifiers, proteins, intent, raw: combinedRaw });

  return {
    ...baseQuery,
    raw: latestMessage || baseQuery.raw,
    normalized: normalizeText(latestMessage || baseQuery.raw),
    budget,
    budgetDetails,
    budgetMentioned,
    walkingTimeDetails,
    maxWalkingMinutes,
    wantsNearby,
    budgetScope,
    explicitTotalBudget,
    intent,
    cuisines,
    cuisine: cuisines[0] || null,
    modifiers,
    proteins,
    requestedProteins: proteins,
    requestedProteinTerms,
    requestedDrinkTerms,
    requestedIngredientTerms: unique([...requestedProteinTerms, ...requestedDrinkTerms]),
    excludedFoods,
    excludedDrinks,
    excludedProteins,
    excludedModifiers,
    broadCategories,
    broadCategory: broadCategories[0] || null,
    dishTypes: requestedFoods,
    requestedFoods,
    requestedDrinks,
    requestedExactDishTerms,
    requestedDishTerms,
    resolvedFoodType: requestedDishTerms[0] || null,
    resolvedFoodTypes: requestedDishTerms,
    isComboRequest: comboRequested,
    needsDrinkTypeForCombo,
    needsFoodTypeForCombo,
    wantsFood: intent === 'food' || intent === 'combo',
    wantsDrink: intent === 'drink' || intent === 'combo',
    isFoodOnlyRequest: requestedFoods.length > 0 && requestedDrinks.length === 0 && !comboRequested,
    isDrinkOnlyRequest: requestedDrinks.length > 0 && requestedFoods.length === 0 && !comboRequested,
    requiresMainDish: intent === 'food' || (intent === 'combo' && requestedFoods.length > 0),
    shouldRecommend: clarificationMode === null || behaviorType === 'correction_request' || behaviorType === 'exploratory_comparison',
    shouldClarify: clarificationMode !== null && !(behaviorType === 'correction_request' && requestedFoods.length + requestedDrinks.length > 0 && budgetMentioned),
    clarificationMode,
    clarificationOptions: buildGenericOptions(baseQuery.lexiconSummary || buildTypeLexicon({})),
    behaviorType,
    correctedEntities: {
      removedDrinkTypes: removedDrinks,
      addedDrinkTypes: addedDrinks,
    },
    preferenceProfile,
    strictnessLevel: buildStrictnessLevel({ cuisines, requestedFoods, requestedDrinks: specificRequestedDrinks, budgetMentioned }),
    shouldAskBudget: !budgetMentioned,
    hard_constraints: {
      excludeAddon: true,
      excludeDrinkOnlyForFood: intent === 'food',
      excludeSnackOnlyForJapanese: cuisines.includes('japanese'),
    },
  };
};

export const parseConversationQuery = ({ latestMessage = '', messages = [], dataset } = {}) => {
  const conversationContext = buildConversationContext(messages);
  const behaviorType = classifyTurnBehavior({ latestMessage, conversationContext });
  const shouldResetContext = shouldIgnorePreviousContext(behaviorType);
  const effectiveContext = shouldResetContext ? '' : conversationContext;
  const baseQuery = parseQuery(latestMessage || effectiveContext || '', { dataset, behaviorType });

  if (!effectiveContext || normalizeText(effectiveContext) === normalizeText(latestMessage || '')) {
    return {
      ...baseQuery,
      behaviorType,
      conversationContext: effectiveContext,
    };
  }

  const contextQuery = parseQuery(effectiveContext, { dataset, behaviorType });
  return {
    ...mergeQueryState({ contextQuery, baseQuery, latestMessage, behaviorType }),
    conversationContext: effectiveContext,
  };
};

export const parseQuery = (rawMessage = '', { dataset, behaviorType = 'explicit_request' } = {}) => {
  const raw = String(rawMessage || '').trim();
  const tokens = tokenize(raw);
  const keywords = tokens.filter((token) => !STOP_WORDS.has(token));
  const budgetDetails = extractBudgetDetails(raw);
  const walkingTimeDetails = extractWalkingTimeDetails(raw);
  const maxWalkingMinutes = walkingTimeDetails?.amount ?? null;
  const wantsNearby = hasNearbyLanguage(raw) || maxWalkingMinutes !== null;
  const budget = budgetDetails?.amount ?? null;
  const budgetMentioned = Boolean(budgetDetails && Number.isFinite(Number(budgetDetails.amount)));
  const slots = parseSlots(raw, dataset);
  const comboRequested = Boolean(slots.isComboRequest || (slots.requestedFoods.length > 0 && slots.requestedDrinks.length > 0));
  const specificRequestedDrinks = slots.requestedDrinks.filter((type) => !GENERIC_DRINK_TYPES.has(type));
  const explicitTotalBudget = budgetDetails?.operator === 'exact_total' || hasTotalBudgetLanguage(raw);
  const budgetScope = explicitTotalBudget || comboRequested ? 'total' : 'item';
  const intent = resolveIntent({
    requestedFoods: slots.requestedFoods,
    requestedDrinks: slots.requestedDrinks,
    proteins: slots.proteins,
    broadCategories: slots.broadCategories,
    cuisines: slots.cuisines,
    modifiers: slots.modifiers,
    comboRequested,
    budgetMentioned,
    raw,
  });
  const needsDrinkTypeForCombo = comboRequested && slots.requestedFoods.length > 0 && specificRequestedDrinks.length === 0;
  const needsFoodTypeForCombo = comboRequested && slots.requestedDrinks.length > 0 && slots.requestedFoods.length === 0 && slots.proteins.length === 0;
  const hasMeaningfulSignal = slots.requestedFoods.length || slots.requestedDrinks.length || slots.cuisines.length || slots.modifiers.length || slots.proteins.length || slots.excludedFoods.length || slots.excludedDrinks.length || slots.excludedProteins.length || slots.excludedModifiers.length || budgetMentioned || comboRequested;

  let clarificationMode = null;
  if (intent === 'greeting') clarificationMode = 'greeting';
  else if (!budgetMentioned && hasMeaningfulSignal) clarificationMode = 'missing_budget';
  else if (needsDrinkTypeForCombo) clarificationMode = 'missing_drink_type';
  else if (needsFoodTypeForCombo) clarificationMode = 'missing_food_type';
  else if (!hasMeaningfulSignal) clarificationMode = 'missing_both';

  const shouldRecommend = behaviorType !== 'greeting' && clarificationMode === null;
  const preferenceProfile = buildPreferenceProfile({
    requestedFoods: slots.requestedFoods,
    requestedDrinks: slots.requestedDrinks,
    cuisines: slots.cuisines,
    modifiers: slots.modifiers,
    proteins: slots.proteins,
    intent,
    raw,
  });

  return {
    raw,
    normalized: slots.normalized,
    tokens,
    keywords,
    budget,
    budgetDetails,
    budgetMentioned,
    walkingTimeDetails,
    maxWalkingMinutes,
    wantsNearby,
    budgetScope,
    explicitTotalBudget,
    intent,
    cuisines: slots.cuisines,
    cuisine: slots.cuisines[0] || null,
    proteins: slots.proteins,
    requestedProteins: slots.proteins,
    requestedProteinTerms: slots.requestedProteinTerms || [],
    requestedDrinkTerms: slots.requestedDrinkTerms || [],
    requestedIngredientTerms: slots.requestedIngredientTerms || [],
    excludedFoods: slots.excludedFoods,
    excludedDrinks: slots.excludedDrinks,
    excludedProteins: slots.excludedProteins,
    excludedModifiers: slots.excludedModifiers,
    dishTypes: slots.requestedFoods,
    requestedFoods: slots.requestedFoods,
    requestedDrinks: slots.requestedDrinks,
    requestedExactDishTerms: slots.requestedExactDishTerms || [],
    requestedDishTerms: slots.resolvedTypes,
    resolvedFoodType: slots.resolvedTypes[0] || null,
    resolvedFoodTypes: slots.resolvedTypes,
    broadCategory: slots.broadCategories[0] || null,
    broadCategories: slots.broadCategories,
    modifiers: slots.modifiers,
    foodTypeStatus: slots.resolvedTypes.length ? 'resolved' : slots.broadCategories.length || slots.cuisines.length ? 'broad' : slots.modifiers.length ? 'modifier_only' : 'missing',
    isComboRequest: comboRequested,
    needsDrinkTypeForCombo,
    needsFoodTypeForCombo,
    wantsFood: intent === 'food' || intent === 'combo',
    wantsDrink: intent === 'drink' || intent === 'combo',
    isFoodOnlyRequest: slots.requestedFoods.length > 0 && slots.requestedDrinks.length === 0 && !comboRequested,
    isDrinkOnlyRequest: slots.requestedDrinks.length > 0 && slots.requestedFoods.length === 0 && !comboRequested,
    shouldRecommend,
    shouldClarify: !shouldRecommend,
    clarificationMode,
    clarificationOptions: buildGenericOptions(slots.lexicon),
    behaviorType,
    lexiconSummary: slots.lexicon,
    requiresMainDish: intent === 'food' || (intent === 'combo' && slots.requestedFoods.length > 0),
    hard_constraints: {
      excludeAddon: true,
      excludeDrinkOnlyForFood: intent === 'food',
      excludeSnackOnlyForJapanese: slots.cuisines.includes('japanese'),
    },
    shouldAskBudget: !budgetMentioned,
    preferenceProfile,
    strictnessLevel: buildStrictnessLevel({
      cuisines: slots.cuisines,
      requestedFoods: slots.requestedFoods,
      requestedDrinks: specificRequestedDrinks,
      budgetMentioned,
    }),
    correctedEntities: {
      removedDrinkTypes: [],
      addedDrinkTypes: [],
    },
  };
};
