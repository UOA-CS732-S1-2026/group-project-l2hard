const STOP_WORDS = new Set([
  'i',
  'me',
  'my',
  'want',
  'would',
  'like',
  'to',
  'eat',
  'drink',
  'have',
  'get',
  'give',
  'show',
  'need',
  'some',
  'a',
  'an',
  'the',
  'for',
  'with',
  'and',
  'or',
  'please',
  'hi',
  'hello',
  'hey',
  'suggestion',
  'suggest',
  'recommend',
  'recommendation',
  'recommendations',
  'do',
  'you',
  'any',
  'can',
  'could',
  'something',
]);

const CUISINE_KEYWORDS = [
  'japanese',
  'korean',
  'chinese',
  'thai',
  'vietnamese',
  'malaysian',
  'indian',
  'western',
  'mexican',
  'italian',
];

const FOOD_TERMS = [
  'steak',
  'beef',
  'chicken',
  'pork',
  'fish',
  'seafood',
  'burger',
  'salad',
  'noodle',
  'noodles',
  'ramen',
  'udon',
  'rice',
  'bento',
  'dumpling',
  'wrap',
  'bun',
  'soup',
  'pizza',
  'pasta',
  'sandwich',
];

const DRINK_TERMS = [
  'tea',
  'lemon tea',
  'milk tea',
  'bubble tea',
  'boba',
  'coffee',
  'smoothie',
  'juice',
  'latte',
  'espresso',
  'americano',
  'coke',
  'cola',
  'sprite',
  'water',
];

const PROTEIN_TERMS = [
  'beef',
  'steak',
  'chicken',
  'pork',
  'fish',
  'seafood',
  'lamb',
  'tofu',
  'vegan',
  'vegetarian',
];

const DISH_TYPE_TERMS = [
  'burger',
  'salad',
  'noodle',
  'noodles',
  'ramen',
  'udon',
  'rice',
  'bento',
  'dumpling',
  'wrap',
  'bun',
  'soup',
  'pizza',
  'pasta',
  'sandwich',
];

const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[$,]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenize = (value = '') => normalizeText(value).split(' ').filter(Boolean);

const unique = (items = []) => [...new Set(items.filter(Boolean))];

const extractBudget = (text = '') => {
  const budgetMatch =
    text.match(/\b(?:under|below|within|budget)\s*\$?\s*(\d+(?:\.\d+)?)\b/i) ||
    text.match(/\$\s*(\d+(?:\.\d+)?)\b/) ||
    text.match(/\b(\d+(?:\.\d+)?)\s*(?:dollars|bucks)\b/i);

  if (!budgetMatch) return null;
  return Number(budgetMatch[1]);
};

const detectMultiWordDrinks = (text = '') => {
  const found = [];
  const lower = normalizeText(text);

  if (lower.includes('lemon tea')) found.push('lemon tea');
  if (lower.includes('milk tea')) found.push('milk tea');
  if (lower.includes('bubble tea')) found.push('bubble tea');

  return found;
};

const detectTerms = (tokens = [], termList = []) =>
  unique(tokens.filter((token) => termList.includes(token)));

const detectCuisine = (tokens = []) => tokens.find((token) => CUISINE_KEYWORDS.includes(token)) || null;

export const parseQuery = (rawMessage = '') => {
  const raw = String(rawMessage || '').trim();
  const normalized = normalizeText(raw);
  const tokens = tokenize(raw);
  const budget = extractBudget(raw);

  const multiWordDrinks = detectMultiWordDrinks(raw);
  const cuisines = unique([detectCuisine(tokens)].filter(Boolean));

  const proteins = detectTerms(tokens, PROTEIN_TERMS);
  const dishTypes = detectTerms(tokens, DISH_TYPE_TERMS).map((item) =>
    item === 'noodles' ? 'noodle' : item
  );

  const foodsFromTokens = detectTerms(tokens, FOOD_TERMS);
  const drinksFromTokens = detectTerms(tokens, DRINK_TERMS).filter(
    (item) => !['tea'].includes(item)
  );

  const requestedFoods = unique([
    ...foodsFromTokens,
    ...proteins,
    ...dishTypes,
  ]);

  const requestedDrinks = unique([
    ...multiWordDrinks,
    ...drinksFromTokens,
    ...(tokens.includes('tea') ? ['tea'] : []),
    ...(tokens.includes('coffee') ? ['coffee'] : []),
    ...(tokens.includes('smoothie') ? ['smoothie'] : []),
  ]);

  const filteredKeywords = tokens.filter((token) => !STOP_WORDS.has(token));

  const wantsFood = requestedFoods.length > 0 || /\bfood|lunch|dinner|meal\b/.test(normalized);
  const wantsDrink = requestedDrinks.length > 0 || /\bdrink|beverage\b/.test(normalized);

  const hasStrongFoodSignal =
    requestedFoods.length > 0 ||
    proteins.length > 0 ||
    dishTypes.length > 0 ||
    cuisines.length > 0;

  const isComboRequest =
    wantsFood &&
    wantsDrink &&
    (normalized.includes('and') || normalized.includes('with'));

  const intent = wantsFood && !wantsDrink
    ? 'food'
    : wantsDrink && !wantsFood
      ? 'drink'
      : wantsFood && wantsDrink
        ? 'combo'
        : 'general';

  return {
    raw,
    normalized,
    tokens,
    keywords: filteredKeywords,
    budget,
    intent,
    cuisines,
    cuisine: cuisines[0] || null,
    proteins,
    dishTypes,
    requestedFoods,
    requestedDrinks,
    isComboRequest,
    wantsFood,
    wantsDrink,
    shouldAskBudget: !budget && filteredKeywords.length <= 1 && !hasStrongFoodSignal,
  };
};