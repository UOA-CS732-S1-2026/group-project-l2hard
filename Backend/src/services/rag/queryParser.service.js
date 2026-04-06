const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/crusin/g, 'cuisine')
    .replace(/noddles/g, 'noodles')
    .replace(/raman/g, 'ramen')
    .replace(/[^a-z0-9\s$]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenize = (value = '') => normalizeText(value).split(' ').filter(Boolean);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'want', 'need', 'some', 'something',
  'please', 'have', 'like', 'give', 'recommend', 'recommendation', 'eat', 'get', 'find', 'looking',
  'would', 'can', 'could', 'to', 'a', 'an', 'me'
]);

const CUISINE_KEYWORDS = ['chinese', 'japanese', 'korean', 'thai', 'indian', 'malaysian', 'vietnamese', 'mexican', 'italian'];
const DRINK_KEYWORDS = ['drink', 'tea', 'coffee', 'boba', 'smoothie', 'juice'];
const FOOD_KEYWORDS = ['food', 'meal', 'lunch', 'dinner', 'rice', 'noodle', 'noodles', 'pasta', 'pizza', 'burger', 'dumpling', 'salad', 'soup', 'steak', 'beef', 'chicken', 'lamb', 'pork', 'fish', 'wrap', 'bun'];
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const MOOD_KEYWORDS = ['comfort', 'warm', 'light', 'healthy', 'sweet', 'savory', 'spicy', 'quick', 'filling'];
const PROTEIN_GROUPS = {
  beef: ['beef', 'steak', 'bulgogi', 'brisket', 'gyudon', 'angus'],
  chicken: ['chicken', 'karaage', 'teriyaki'],
  pork: ['pork', 'bacon', 'ham', 'char', 'siu'],
  lamb: ['lamb'],
  fish: ['fish', 'salmon', 'tuna', 'eel'],
  seafood: ['seafood', 'prawn', 'shrimp', 'mussel', 'squid'],
  vegetarian: ['vegan', 'vegetarian', 'tofu', 'veggie']
};
const DISH_TYPES = ['bowl', 'box', 'bento', 'burger', 'pizza', 'pasta', 'noodle', 'noodles', 'rice', 'wrap', 'sandwich', 'soup', 'dumpling', 'salad', 'don', 'bun', 'ramen', 'udon', 'smoothie', 'coffee', 'tea'];
const ADDON_SIGNALS = ['extra', 'addon', 'add', 'topping', 'sauce', 'cheese', 'olives'];
const SIDE_SIGNALS = ['side', 'chips', 'fries', 'hash', 'cracker'];
const NEGATIVE_PATTERNS = [
  { pattern: 'no drink', value: 'drink' },
  { pattern: 'without drink', value: 'drink' },
  { pattern: 'no cheese', value: 'cheese' },
  { pattern: 'no spicy', value: 'spicy' },
  { pattern: 'main dish only', value: 'main_dish_only' },
];

const findBudget = (message = '') => {
  const normalized = normalizeText(message);
  const underMatch = normalized.match(/(?:under|below|less than|budget of|have|around|max(?:imum)?)\s*\$?\s*(\d+(?:\.\d{1,2})?)/i);
  if (underMatch) return Number(underMatch[1]);
  const priceMatch = normalized.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  return priceMatch ? Number(priceMatch[1]) : null;
};

const pickMatches = (tokens = [], source = []) => source.filter((item) => tokens.includes(item));

const buildIntent = (tokens = []) => {
  const tokenSet = new Set(tokens);
  const wantsDrink = DRINK_KEYWORDS.some((signal) => tokenSet.has(signal));
  const wantsFood = FOOD_KEYWORDS.some((signal) => tokenSet.has(signal));
  if (wantsDrink && !wantsFood) return 'drink';
  if (wantsFood && !wantsDrink) return 'food';
  return 'either';
};

const extractProteins = (tokens = []) => {
  const matched = new Set();
  Object.entries(PROTEIN_GROUPS).forEach(([canonical, signals]) => {
    if (signals.some((signal) => tokens.includes(signal))) matched.add(canonical);
  });
  return [...matched];
};

const extractDishTypes = (tokens = []) => {
  const normalized = tokens.map((token) => (token === 'ramen' || token === 'udon' || token === 'noodle' ? 'noodles' : token));
  return [...new Set(DISH_TYPES.filter((item) => normalized.includes(item)).map((item) => (item === 'ramen' || item === 'udon' || item === 'noodle' ? 'noodles' : item)))];
};

const extractExclusions = (message = '') => NEGATIVE_PATTERNS.filter((item) => normalizeText(message).includes(item.pattern)).map((item) => item.value);


export const parseQuery = (message = '') => {
  const normalizedMessage = normalizeText(message);
  const tokens = tokenize(message);
  const keywords = [...new Set(tokens)].filter((token) => token.length > 2 && !STOP_WORDS.has(token) && !/^\d+$/.test(token));
  const budget = findBudget(message);
  const cuisines = pickMatches(tokens, CUISINE_KEYWORDS);
  const mealType = pickMatches(tokens, MEAL_TYPES)[0] || null;
  const mood = pickMatches(tokens, MOOD_KEYWORDS)[0] || null;
  const intent = buildIntent(tokens);
  const proteins = extractProteins(tokens);
  const dishTypes = extractDishTypes(tokens);
  const exclusions = extractExclusions(message);
  const wantsCheap = keywords.some((keyword) => ['cheap', 'budget', 'affordable', 'student', 'value', 'under'].includes(keyword)) || budget != null;
  const wantsHighRated = keywords.some((keyword) => ['best', 'top', 'popular', 'rating', 'rated'].includes(keyword));
  const openNowRequired = keywords.some((keyword) => ['open', 'now', 'currently'].includes(keyword));
  const distancePreference = keywords.some((keyword) => ['near', 'nearby', 'close', 'walking', 'campus'].includes(keyword)) ? 'near' : null;
  const diningGoal = mood === 'filling'
    ? 'filling'
    : mood === 'quick'
      ? 'quick'
      : mood === 'light' || mood === 'healthy'
        ? 'light'
        : null;

  const requestedDishTerms = keywords.filter((keyword) =>
    ['steak', 'beef', 'chicken', 'pork', 'lamb', 'fish', 'tea', 'coffee', 'pizza', 'burger', 'noodle', 'noodles', 'rice', 'salad', 'dumpling', 'pasta', 'wrap', 'bun', 'ramen', 'udon'].includes(keyword)
  );

  const requiresMainDish =
    intent !== 'drink' &&
    !dishTypes.some((type) => ['smoothie', 'coffee', 'tea'].includes(type)) &&
    !requestedDishTerms.some((term) => ADDON_SIGNALS.includes(term) || SIDE_SIGNALS.includes(term));

  const hasStrongFoodSignal =
    proteins.length > 0 ||
    dishTypes.length > 0 ||
    requestedDishTerms.length > 0 ||
    Boolean(cuisine);
  return {
    raw: message,
    normalized: normalizedMessage,
    tokens,
    keywords,
    budget,
    price_cap: budget,
    intent,
    cuisine: cuisines[0] || null,
    cuisines,
    meal_type: mealType,
    mood,
    dining_goal: diningGoal,
    distance_preference: distancePreference,
    open_now_required: openNowRequired,
    food_or_drink: intent,
    wantsCheap,
    wantsHighRated,
    proteins,
    dish_types: dishTypes,
    exclude_types: exclusions,
    requested_dish_terms: requestedDishTerms,
    requires_main_dish: exclusions.includes('main_dish_only') ? true : requiresMainDish,
    hard_constraints: {
      proteins,
      dishTypes,
      cuisines,
      requestedDishTerms,
      excludeAddon: !keywords.some((keyword) => ADDON_SIGNALS.includes(keyword)),
      requiresMainDish: exclusions.includes('main_dish_only') ? true : requiresMainDish,
    },
    shouldAskBudget: !budget && keywords.length <= 1 && !hasStrongFoodSignal,
  };
};
