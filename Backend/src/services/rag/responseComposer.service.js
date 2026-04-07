/**
 * Formats numeric price as "$XX.XX" string.
 * @param {number|string} value - Price value.
 * @returns {string|null} Formatted price or null if invalid.
 */
const formatPrice = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return `$${number.toFixed(2)}`;
};

/**
 * Checks if value is non-empty/non-null.
 * @param {*} value - Value to check.
 * @returns {boolean} True if has value.
 */
const hasValue = (value) => value !== null && value !== undefined && value !== '';

/**
 * Converts value to array if not already.
 * @param {*} value - Input value.
 * @returns {Array} Array version.
 */
const toArray = (value) => (Array.isArray(value) ? value : []);

/**
 * Gathers all requested food/drink/dish terms from query.
 * @param {Object} query - Parsed query object.
 * @returns {string[]} Combined requested terms.
 */
const getRequestedTerms = (query = {}) => [
  ...toArray(query.requestedFoods),
  ...toArray(query.requestedDrinks),
  ...toArray(query.requestedDishTerms),
  ...toArray(query.requested_dish_terms),
].filter(Boolean);

/**
 * Builds human-readable reason why food candidate matches query.
 * Matches terms, budget, cuisine; falls back to generic.
 * @param {Object} candidate - Menu item candidate.
 * @param {Object} query - Parsed user query.
 * @returns {string} Explanation sentence.
 */
const buildFoodReason = (candidate = {}, query = {}) => {
  const parts = [];
  const lowerText = [
    candidate.name,
    candidate.normalizedCategory,
    ...(candidate.dishTypes || []),
    ...(candidate.proteinTags || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const requestedTerms = getRequestedTerms(query);
  const matchedRequestedTerm = requestedTerms.find((term) => lowerText.includes(String(term).toLowerCase()));

  if (matchedRequestedTerm) {
    parts.push(`matches your ${matchedRequestedTerm} request`);
  } else if (query.proteins?.length && candidate.proteinTags?.some((tag) => query.proteins.includes(tag))) {
    parts.push(`matches your ${query.proteins.join('/')} preference`);
  } else if (query.dishTypes?.length && candidate.dishTypes?.some((tag) => query.dishTypes.includes(tag))) {
    parts.push(`fits the ${query.dishTypes.join('/')} type you asked for`);
  }

  if (hasValue(query.budget) && hasValue(candidate.price) && Number(candidate.price) <= Number(query.budget)) {
    parts.push(`stays within your ${formatPrice(query.budget)} budget`);
  }

  if (query.cuisines?.length && candidate.cuisineTags?.some((tag) => query.cuisines.includes(tag))) {
    parts.push(`fits your ${query.cuisines.join('/')} preference`);
  }

  if (!parts.length) {
    parts.push('is one of the closest matches from the available menu data');
  }

  const restaurantPart = candidate.restaurantName
    ? `from ${candidate.restaurantName}`
    : 'from one of the available nearby restaurants';

  return `${parts.slice(0, 2).join(' and ')} ${restaurantPart}.`;
};

/**
 * Builds reason for food+drink combo recommendation.
 * @param {Object} foodCandidate - Food item.
 * @param {Object} drinkCandidate - Drink item.
 * @param {Object} query - Query.
 * @returns {string} Combo explanation.
 */
const buildComboReason = (foodCandidate = {}, drinkCandidate = {}, query = {}) => {
  const parts = [];
  const foodName = foodCandidate.name || 'The food item';
  const drinkName = drinkCandidate.name || 'the drink';
  const total = Number(foodCandidate.price || 0) + Number(drinkCandidate.price || 0);

  parts.push(`${foodName} covers your food request`);
  parts.push(`${drinkName} covers your drink request`);

  if (hasValue(query.budget) && Number.isFinite(total) && total <= Number(query.budget)) {
    parts.push(`the total stays within your ${formatPrice(query.budget)} budget`);
  }

  const restaurantNames = [foodCandidate.restaurantName, drinkCandidate.restaurantName]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index);

  if (restaurantNames.length === 1) {
    parts.push(`both come from ${restaurantNames[0]}`);
  }

  return `${parts.join(', ')}.`;
};

/**
 * Normalizes LLM JSON output, extracts reply/reasons.
 * @param {Object} llmOutput - Raw LLM response.
 * @returns {Object} Normalized {replyText, followUpQuestion, reasonByMenuId}.
 */
const normalizeLlmOutput = (llmOutput = {}) => {
  const recommendations = Array.isArray(llmOutput?.recommendations)
    ? llmOutput.recommendations.filter((item) => item && typeof item === 'object')
    : [];

  const reasonByMenuId = new Map();
  recommendations.forEach((item) => {
    if (!item.menu_id || typeof item.reason !== 'string' || !item.reason.trim()) return;
    reasonByMenuId.set(String(item.menu_id), item.reason.trim());
  });

  return {
    replyText:
      typeof llmOutput?.reply_text === 'string' && llmOutput.reply_text.trim()
        ? llmOutput.reply_text.trim()
        : null,
    followUpQuestion:
      typeof llmOutput?.follow_up_question === 'string' && llmOutput.follow_up_question.trim()
        ? llmOutput.follow_up_question.trim()
        : null,
    reasonByMenuId,
  };
};

/**
 * Builds unique restaurant list with map URLs from candidates.
 * @param {Array} items - Candidates/restaurants.
 * @returns {Array} Deduped restaurant objects.
 */
const buildRestaurantList = (items = []) =>
  items
    .filter(Boolean)
    .map((item) => ({
      name: item.restaurantName || 'Unknown Restaurant',
      mapUrl: item.mapUrl || item.googleMapsUrl || null,
      type: 'restaurant',
    }))
    .filter((item, index, array) => item.mapUrl && array.findIndex((entry) => entry.name === item.name && entry.mapUrl === item.mapUrl) === index);

/**
 * Builds structured recommendation object for single menu item.
 * @param {Object} candidate - Menu candidate.
 * @param {Object} query - User query.
 * @param {Map} llmReasonByMenuId - LLM reasons.
 * @returns {Object} Formatted recommendation.
 */
const buildSingleRecommendation = (candidate, query, llmReasonByMenuId) => ({
  id: String(candidate.id),
  menu_id: String(candidate.id),
  title: candidate.name,
  name: candidate.name,
  price: Number(candidate.price),
  price_breakdown: {
    isCombo: false,
    item1Price: null,
    item2Price: null,
    totalPrice: Number(candidate.price),
    displayText: formatPrice(candidate.price) || 'Price unavailable',
  },
  restaurant_name: candidate.restaurantName || '',
  restaurantName: candidate.restaurantName || '',
  reason:
    llmReasonByMenuId.get(String(candidate.id)) ||
    buildFoodReason(candidate, query),
  evidence: [],
  recommendationType: 'single',
  imageUrl: candidate.imageUrl || null,
  map_url: candidate.mapUrl || candidate.googleMapsUrl || null,
  mapUrl: candidate.mapUrl || candidate.googleMapsUrl || null,
  restaurants: buildRestaurantList([candidate]),
  score: candidate.score,
});

/**
 * Builds structured recommendation for food+drink combo.
 * @param {Object} comboCandidate - Combo {food, drink}.
 * @param {Object} query - Query.
 * @param {Map} llmReasonByMenuId - LLM reasons.
 * @returns {Object} Combo recommendation.
 */
const buildComboRecommendation = (comboCandidate, query, llmReasonByMenuId) => {
  const food = comboCandidate.food;
  const drink = comboCandidate.drink;
  const totalPrice = Number((Number(food?.price || 0) + Number(drink?.price || 0)).toFixed(2));
  const foodReason = llmReasonByMenuId.get(String(food?.id));
  const drinkReason = llmReasonByMenuId.get(String(drink?.id));

  return {
    id: `combo:${food?.id}:${drink?.id}`,
    menu_id: `combo:${food?.id}:${drink?.id}`,
    title: `${food?.name || 'Food'} + ${drink?.name || 'Drink'}`,
    name: `${food?.name || 'Food'} + ${drink?.name || 'Drink'}`,
    price: totalPrice,
    price_breakdown: {
      isCombo: true,
      item1Price: Number(food?.price || 0),
      item2Price: Number(drink?.price || 0),
      totalPrice,
      displayText: `${formatPrice(food?.price) || '$0.00'} + ${formatPrice(drink?.price) || '$0.00'} = ${formatPrice(totalPrice) || '$0.00'}`,
    },
    restaurant_name: [food?.restaurantName, drink?.restaurantName].filter(Boolean).join(' + '),
    restaurantName: [food?.restaurantName, drink?.restaurantName].filter(Boolean).join(' + '),
    reason:
      [foodReason, drinkReason].filter(Boolean).join(' ') ||
      buildComboReason(food, drink, query),
    evidence: [],
    recommendationType: 'combo',
    imageUrl: food?.imageUrl || drink?.imageUrl || null,
    map_url: food?.mapUrl || food?.googleMapsUrl || drink?.mapUrl || drink?.googleMapsUrl || null,
    mapUrl: food?.mapUrl || food?.googleMapsUrl || drink?.mapUrl || drink?.googleMapsUrl || null,
    restaurants: buildRestaurantList([food, drink]),
    items: [food, drink].filter(Boolean),
  };
};

/**
 * Composes final response from retrieval + LLM/fallback.
 * Handles budget ask, no matches, combos, top candidates.
 * @param {Object} query - Parsed query.
 * @param {Array} topMenuCandidates - Top menu items.
 * @param {Object|null} comboCandidate - Best combo.
 * @param {Object|null} llmOutput - LLM response or null.
 * @returns {Object} {reply_text, recommendations, follow_up_question}.
 */
const formatOptions = (options = []) => options.filter(Boolean).slice(0, 5).join(', ');

const buildClarificationResponse = (query = {}) => {
  const optionsText = formatOptions(query.clarificationOptions || []);
  const resolvedText = (query.resolvedFoodTypes || []).map((item) => String(item).replace(/_/g, ' ')).join(' and ');
  const broadLabel = query.cuisine
    ? `${query.cuisine} food`
    : String(query.broadCategory || 'food').replace(/_/g, ' ');
  const modifierLabel = (query.modifiers || []).map((item) => String(item).replace(/_/g, ' ')).join(' and ');

  if (query.clarificationMode === 'missing_budget') {
    return {
      reply_text: `What budget do you have in mind for ${resolvedText || 'that'}?`,
      recommendations: [],
      follow_up_question: optionsText ? `You can say ${optionsText}.` : 'You can say under $10, under $15, or under $20.',
    };
  }

  if (query.clarificationMode === 'broad_food_type') {
    return {
      reply_text: `What kind of ${broadLabel} do you want?`,
      recommendations: [],
      follow_up_question: optionsText
        ? `You can choose ${optionsText}. Also tell me your budget.`
        : 'Tell me the food type you want and your budget.',
    };
  }

  if (query.clarificationMode === 'modifier_only') {
    return {
      reply_text: `Got it. For something ${modifierLabel || 'like that'}, what type do you want?`,
      recommendations: [],
      follow_up_question: optionsText
        ? `You can choose ${optionsText}. Also tell me your budget.`
        : 'Tell me the food type you want and your budget.',
    };
  }

  if (query.clarificationMode === 'missing_food_type') {
    return {
      reply_text: 'What kind of food or drink do you want?',
      recommendations: [],
      follow_up_question: optionsText
        ? `You can choose ${optionsText}.`
        : 'You can tell me something like burger, noodles, salad, or coffee.',
    };
  }

  return {
    reply_text: 'Tell me the food type you want and your budget.',
    recommendations: [],
    follow_up_question: optionsText
      ? `For example, you can choose ${optionsText} and add a budget like under $15.`
      : 'For example, say burger under $15 or salad under $20.',
  };
};

export const composeStructuredResponse = ({
  query,
  topMenuCandidates = [],
  comboCandidate = null,
  llmOutput = null,
}) => {
  if (query.shouldClarify) {
    return buildClarificationResponse(query);
  }

  const normalizedLlm = normalizeLlmOutput(llmOutput);

  if (comboCandidate?.food && comboCandidate?.drink) {
    return {
      reply_text:
        normalizedLlm.replyText ||
        'I found a food and drink pairing that fits your request.',
      recommendations: [
        buildComboRecommendation(comboCandidate, query, normalizedLlm.reasonByMenuId),
      ],
      follow_up_question: normalizedLlm.followUpQuestion || null,
    };
  }

  if (!topMenuCandidates.length) {
    return {
      reply_text: normalizedLlm.replyText || 'I could not find a strong match yet.',
      recommendations: [],
      follow_up_question:
        normalizedLlm.followUpQuestion ||
        (query.budget
          ? 'Try adding a cuisine, food type, or drink preference.'
          : 'Try adding your budget, food type, or drink preference.'),
    };
  }

  const recommendations = topMenuCandidates.slice(0, 5).map((candidate) =>
    buildSingleRecommendation(candidate, query, normalizedLlm.reasonByMenuId)
  );

  return {
    reply_text:
      normalizedLlm.replyText ||
      `I found ${recommendations.length} options that fit your request.`,
    recommendations,
    follow_up_question: normalizedLlm.followUpQuestion || null,
  };
};
