/**
 * Set of common stop words to filter from user queries for keyword extraction.
 * Helps focus on meaningful terms like food types, cuisines.
 */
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

/**
 * Keywords identifying cuisine preferences in user queries.
 */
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

/**
 * Food-related terms for detecting specific dish preferences.
 */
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

/**
 * Drink-related terms for detecting beverage preferences.
 */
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

/**
 * Protein types for matching dietary or dish preferences.
 */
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

/**
 * Dish type terms for categorization.
 */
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

/**
 * Normalizes text by lowercasing, removing punctuation/currency, collapsing whitespace.
 * @param {string} value - Input text to normalize.
 * @returns {string} Cleaned lowercase text.
 */
const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[$,]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Tokenizes normalized text into words.
 * @param {string} value - Text to tokenize.
 * @returns {string[]} Array of lowercase words.
 */
const tokenize = (value = '') =>

/**
 * Removes duplicates from array while preserving order.
 * @param {Array} items - Input array.
 * @returns {Array} Unique items.
 */
const unique = (items = []) =>

/**
 * Extracts numeric budget from text using regex patterns for "$X", "under $X", etc.
 * @param {string} text - User message.
 * @returns {number|null} Parsed budget or null.
 */
const extractBudget = (text = '') => {
  const budgetMatch =
    text.match(/\b(?:under|below|within|budget)\s*\$?\s*(\d+(?:\.\d+)?)\b/i) ||
    text.match(/\$\s*(\d+(?:\.\d+)?)\b/) ||
    text.match(/\b(\d+(?:\.\d+)?)\s*(?:dollars|bucks)\b/i);

  if (!budgetMatch) return null;
  return Number(budgetMatch[1]);
};

  /**
   * Detects multi-word drink names like "milk tea".
   * @param {string} text - User message.
   * @returns {string[]} Matched drinks.
   */
  const detectMultiWordDrinks = (text = '') => {
    const found = [];
    const lower = normalizeText(text);

    if (lower.includes('lemon tea')) found.push('lemon tea');
    if (lower.includes('milk tea')) found.push('milk tea');
    if (lower.includes('bubble tea')) found.push('bubble tea');

    return found;
  };

  /**
   * Finds matching terms in tokens.
   * @param {string[]} tokens - Tokenized query.
   * @param {string[]} termList - Terms to match.
   * @returns {string[]} Unique matches.
   */
  const detectTerms = (tokens = [], termList = []) =>
    unique(tokens.filter((token) => termList.includes(token)));

  /**
   * Detects first matching cuisine keyword.
   * @param {string[]} tokens - Query tokens.
   * @returns {string|null} Cuisine or null.
   */
  const detectCuisine = (tokens = []) =>

/**
 * Main entry: Parses raw user message into structured query object for RAG retrieval.
 * Detects intent (food/drink/combo), budget, cuisines, foods/drinks.
 * @param {string} rawMessage - Raw user input e.g. "Japanese noodles under $15".
 * @returns {Object} Query with raw, tokens, budget, intent, cuisines, requestedFoods/Drinks, etc.
 * @example {intent: 'food', budget: 15, cuisines: ['japanese'], requestedFoods: ['noodle']}
 */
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