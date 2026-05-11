const formatPrice = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return `$${number.toFixed(2)}`;
};

const hasValue = (value) => value !== null && value !== undefined && value !== '';
const toArray = (value) => (Array.isArray(value) ? value : []);
const humanize = (value = '') => String(value || '').replace(/_/g, ' ');
const normalize = (value = '') => String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const hasOpeningConstraint = (query = {}) => query.openingHoursIntent === true;

const buildOpeningAwareNoMatchText = (query = {}, label = 'match') => {
  if (!hasOpeningConstraint(query)) {
    return `I could not find a clear ${label} match in the current menu data.`;
  }

  return `I could not find a safely open ${label} option right now.`;
};

const getRequestedTerms = (query = {}) => [
  ...toArray(query.requestedFoods),
  ...toArray(query.requestedDrinks),
  ...toArray(query.requestedDishTerms),
  ...toArray(query.proteins),
].filter(Boolean);

const getRequestedDrinkLabels = (query = {}) =>
  [...new Set([...toArray(query.requestedDrinkTerms), ...toArray(query.requestedDrinks)]
    .map(humanize)
    .filter((item) => item && item !== 'drink'))];

const getCandidateText = (candidate = {}) => normalize([
  candidate.name,
  candidate.normalizedCategory,
  candidate.primaryDishType,
  ...(candidate.dishTypes || []),
  ...(candidate.proteinTags || []),
  ...(candidate.cuisineTags || []),
].filter(Boolean).join(' '));

const GENERIC_REASON_PATTERNS = [
  /^budget friendly[.!]?$/i,
  /^affordable[.!]?$/i,
  /^good option[.!]?$/i,
  /^nice choice[.!]?$/i,
  /^great pick[.!]?$/i,
  /^fits your request[.!]?$/i,
  /^matches your request[.!]?$/i,
  /^it stays within your budget[.!]?$/i,
];

const isGenericOnly = (value = '') => {
  const normalized = normalize(value);
  if (!normalized) return true;
  if (GENERIC_REASON_PATTERNS.some((pattern) => pattern.test(normalized))) return true;
  return normalized.split(' ').filter((token) => token.length > 2).length < 6;
};

const buildReasonCoverage = (candidate = {}, query = {}) => {
  const text = getCandidateText(candidate);
  const requestedFoods = toArray(query.requestedFoods).map(humanize);
  const requestedDrinks = getRequestedDrinkLabels(query);
  const cuisines = toArray(query.cuisines).map(humanize);
  const proteins = toArray(query.proteins || query.requestedProteins).map(humanize);
  const coverage = {
    coversBudget: query.budget == null ? true : Number.isFinite(Number(candidate.price)),
    coversFood: requestedFoods.length ? requestedFoods.some((term) => text.includes(term)) : true,
    coversDrink: requestedDrinks.length ? requestedDrinks.some((term) => text.includes(term) || (term === 'lemon tea' && text.includes('tea'))) : true,
    coversCuisine: cuisines.length ? cuisines.some((term) => text.includes(term)) : true,
    coversProtein: proteins.length ? proteins.some((term) => text.includes(term)) : true,
    coversCorrection: query.correctedEntities?.removedDrinkTypes?.length ? !text.includes('bubble tea') : true,
    coversLight: query.preferenceProfile?.primaryNeed === 'light_food' ? /(salad|wrap|soup|tea|smoothie|fresh)/.test(text) : true,
    coversMainDish: query.requiresMainDish ? !/(dessert|fries|bun|corn|drink)/.test(text) : true,
  };
  coverage.missing = Object.entries(coverage).filter(([, value]) => value === false).map(([key]) => key);
  return coverage;
};

const buildSingleReason = (candidate = {}, query = {}) => {
  const parts = [];
  const text = getCandidateText(candidate);
  const hasBudget = query?.budget !== null && query?.budget !== undefined && Number.isFinite(Number(query.budget));
  const budget = hasBudget ? Number(query.budget) : null;
  const price = Number(candidate?.price);
  const budgetLabel = query.budgetSource === 'profile' && !query.budgetMentioned
    ? `saved ${formatPrice(budget)} price preference`
    : `${formatPrice(budget)} budget`;

  if (query.preferenceProfile?.primaryNeed === 'light_food') {
    if (/(salad|wrap|soup|tea|smoothie|fresh)/.test(text)) parts.push('It fits the lighter meal idea better than the heavier options');
  }

  const matchedFood = toArray(query.requestedFoods).map(humanize).find((term) => text.includes(term));
  const matchedDrink = getRequestedDrinkLabels(query).find((term) => text.includes(term) || (term === 'lemon tea' && text.includes('tea')));
  const matchedCuisine = toArray(query.cuisines).map(humanize).find((term) => text.includes(term));
  const matchedProtein = toArray(query.proteins || query.requestedProteins).map(humanize).find((term) => text.includes(term));

  if (matchedFood && matchedProtein) parts.push(`It matches your ${matchedProtein} ${matchedFood} request directly`);
  else if (matchedFood) parts.push(`It matches your ${matchedFood} request directly`);
  else if (matchedProtein) parts.push(`It matches your ${matchedProtein} request directly`);
  if (matchedDrink) {
    if (matchedDrink === 'lemon tea' && !text.includes('lemon tea') && text.includes('tea')) {
      parts.push('It is the closest tea-style fallback I found for lemon tea');
    } else {
      parts.push(`It matches the ${matchedDrink} you asked for`);
    }
  }

  if (query.preferenceProfile?.primaryNeed === 'japanese_lunch') {
    if (matchedCuisine) parts.push(`It fits your ${matchedCuisine} preference and still works as a lunch-style main`);
    else if (/(sushi|bento|rice|noodle|soup)/.test(text)) parts.push('It is one of the closest lunch-style options to your Japanese request');
  } else if (matchedCuisine) {
    parts.push(`It fits your ${matchedCuisine} preference`);
  }

  if (query.preferenceProfile?.primaryNeed === 'steak_exact') {
    if (text.includes('steak')) parts.push('It is an exact steak-style match');
    else if (text.includes('beef')) parts.push(`There is no exact steak match in the current data, so ${candidate.name} is one of the closest beef-based mains instead`);
  }

  if (query.correctedEntities?.removedDrinkTypes?.includes('bubble_tea') && query.requestedDrinks?.length) {
    parts.push('I kept the drink side away from bubble tea after your correction');
  }

  if (Number.isFinite(price) && hasBudget) {
    if (query.budgetScope === 'total' && query.isComboRequest) parts.push(`It leaves room within your ${query.budgetSource === 'profile' && !query.budgetMentioned ? 'saved price preference' : `${formatPrice(budget)} total budget`}`);
    else if (price <= budget) {
      if (query.preferenceProfile?.primaryNeed === 'cheap_drink') {
        const remaining = Number((budget - price).toFixed(2));
        parts.push(`At ${formatPrice(price)}, it is cheap and still leaves ${formatPrice(remaining)} under your ${budgetLabel}`);
      } else {
        parts.push(`It stays within your ${budgetLabel}`);
      }
    }
    else parts.push(`It is close to your ${budgetLabel}`);
  }

  if (candidate.distanceLabel) {
    parts.push(candidate.distanceLabel);
  }

  if (candidate.closesTodayAt) {
    parts.push(`it closes at ${candidate.closesTodayAt}`);
  }

  if (query.preferenceProfile?.primaryNeed !== 'cheap_drink') {
    if (Number(candidate.rating) >= 4.3) parts.push(`${candidate.restaurantName || 'The restaurant'} also has a strong rating`);
    else if (candidate.restaurantName) parts.push(`You can get it from ${candidate.restaurantName}`);
  } else if (candidate.restaurantName) {
    parts.push(`You can grab it from ${candidate.restaurantName}`);
  }

  return `${parts.slice(0, 3).join('. ')}.`;
};

const buildComboReason = (comboItems = [], query = {}, matchMeta = {}) => {
  const parts = [];
  const items = toArray(comboItems).filter(Boolean);
  const combinedText = items.map(getCandidateText).join(' ');
  const total = items.reduce((sum, item) => sum + Number(item.price || 0), 0);

  const requestedFoodLabels = uniqueHumanized(query.requestedFoods);
  requestedFoodLabels.forEach((label) => {
    if (combinedText.includes(normalize(label))) parts.push(`It covers the ${label} part you asked for`);
  });
  const requestedDrinkLabels = getRequestedDrinkLabels(query);
  requestedDrinkLabels.forEach((requestedDrink) => {
    if (requestedDrink === 'lemon tea' && !combinedText.includes('lemon tea') && combinedText.includes('tea')) parts.push('I could not find an exact lemon tea, so I used the closest tea-style fallback');
    else parts.push(`It also covers the ${requestedDrink} side`);
  });
  if (query.budget != null && total <= Number(query.budget)) {
    const budgetLabel = query.budgetSource === 'profile' && !query.budgetMentioned
      ? 'saved price preference'
      : `${formatPrice(query.budget)} total budget`;
    parts.push(`the total stays within your ${budgetLabel}`);
  }
  if (matchMeta?.missingRequestedDrink) parts.push(`the drink side is a fallback because ${humanize(matchMeta.missingRequestedDrink)} is missing in the current data`);

  const restaurantNames = items.map((item) => item.restaurantName).filter(Boolean).filter((value, index, array) => array.indexOf(value) === index);
  if (restaurantNames.length === 1) parts.push(`you can get the whole combo from ${restaurantNames[0]}`);
  else if (restaurantNames.length > 1) parts.push(`it still works across ${restaurantNames.join(' and ')}`);

  return `${(parts.length ? parts : ['It bundles the items you asked for into one combo']).slice(0, 4).join('. ')}.`;
};

const buildExactFallbackInfo = (query = {}, recommendations = []) => {
  const exactTerms = uniqueHumanized(query.requestedExactDishTerms);
  if (!exactTerms.length || !recommendations.length) return null;

  const recommendationTitles = recommendations.map((item) => normalize(item.title || item.name || '')).join(' ');
  const exactMatchExists = exactTerms.some((term) => recommendationTitles.includes(normalize(term)));
  if (exactMatchExists) return null;

  const proteinTerms = uniqueHumanized(query.requestedProteinTerms);
  const proteins = proteinTerms.length
    ? proteinTerms
    : uniqueHumanized(query.proteins || query.requestedProteins);
  const foods = removeGenericOverlaps([...proteinTerms], query.requestedFoods);
  const fallbackLabel = [...proteins, ...foods].filter(Boolean).join(' ').trim();
  if (exactTerms[0] === 'sushi' && query.preferenceProfile?.primaryNeed === 'japanese_lunch') {
    return {
      exactLabel: exactTerms[0],
      fallbackLabel: 'the closest Japanese-style',
    };
  }

  return {
    exactLabel: exactTerms[0],
    fallbackLabel: fallbackLabel || 'the closest matching',
  };
};

const STRICT_EXACT_DISH_TERMS = new Set(['ramen', 'udon', 'soba', 'pho']);

const hasExactTitleMatch = (exactTerms = [], recommendations = []) => {
  const recommendationTitles = recommendations.map((item) => normalize(item.title || item.name || '')).join(' ');
  return exactTerms.some((term) => recommendationTitles.includes(normalize(term)));
};

const shouldSuppressStrictExactFallback = (query = {}, recommendations = []) => {
  const exactTerms = uniqueHumanized(query.requestedExactDishTerms);
  if (!exactTerms.some((term) => STRICT_EXACT_DISH_TERMS.has(normalize(term)))) return false;
  return recommendations.length > 0 && !hasExactTitleMatch(exactTerms, recommendations);
};

const buildLeadText = ({ query = {}, recommendations = [], isCombo = false, isNoMatch = false, comboCandidate = null } = {}) => {
  if (query.behaviorType === 'correction_request') {
    if (query.correctedEntities?.removedDrinkTypes?.includes('bubble_tea')) {
      return isCombo
        ? 'Got it, I updated the combo away from bubble tea and toward tea.'
        : 'Got it, I updated the recommendation away from bubble tea.';
    }
    return isCombo ? 'Got it, I updated the combo based on your correction.' : 'Got it, I updated the recommendation based on your correction.';
  }

  if (query.behaviorType === 'exploratory_comparison') {
    return recommendations.length > 1
      ? 'I would start with the first option below, then use the others only if you want to compare price, rating, or walking time.'
      : 'I would start with the option below. I can also switch to something different if you want.';
  }
  if (isNoMatch) return 'I could not find an exact match yet, but I can still narrow it down with one more detail.';
  const exactFallbackInfo = buildExactFallbackInfo(query, recommendations);
  if (exactFallbackInfo) {
    if (hasOpeningConstraint(query)) {
      const fallbackLabel = exactFallbackInfo.exactLabel === 'sushi' ? 'Japanese-style' : exactFallbackInfo.fallbackLabel;
      return `I could not find a safely open ${exactFallbackInfo.exactLabel} option right now, but these ${fallbackLabel} options are still safe to visit.`;
    }
    return `I could not find an exact ${exactFallbackInfo.exactLabel}, so I kept this to ${exactFallbackInfo.fallbackLabel} options instead.`;
  }
  if (isCombo && comboCandidate?.matchMeta?.missingRequestedDrink) {
    const budgetPhrase = query.budget != null ? ' that stays within the price target' : '';
    return `I found a combo${budgetPhrase}, but the drink side uses a fallback because ${humanize(comboCandidate.matchMeta.missingRequestedDrink)} is missing in the data.`;
  }
  if (isCombo) {
    const title = recommendations[0]?.title || '';
    return title
      ? `I would pick this combo: ${title}. It gives you the food and drink decision in one step.`
      : 'I would pick this combo because it gives you the food and drink decision in one step.';
  }
  if (query.preferenceProfile?.primaryNeed === 'japanese_lunch') return recommendations.length > 1 ? 'I would start with the first lunch-style option below for your Japanese request.' : 'I would pick the lunch-style option below for your Japanese request.';
  if (query.preferenceProfile?.primaryNeed === 'light_food') {
    const pricePhrase = query.budget != null ? ' within your price preference' : '';
    return recommendations.length > 1 ? `I would start with the first lighter option below${pricePhrase}.` : `I would pick the lighter option below${pricePhrase}.`;
  }
  return recommendations.length > 1 ? 'I would start with the first option below because it best matches what you asked for.' : 'I would pick the option below because it matches what you asked for.';
};

const buildRestaurantList = (items = []) =>
  items
    .filter((item) => item?.restaurantName)
    .map((item) => ({ name: item.restaurantName, mapUrl: item.mapUrl || item.googleMapsUrl || null, type: 'restaurant' }))
    .filter((item, index, array) => array.findIndex((candidate) => candidate.name === item.name) === index);

const normalizeLlmOutput = (llmOutput = {}) => {
  const recommendations = Array.isArray(llmOutput?.recommendations) ? llmOutput.recommendations : [];
  const reasonByMenuId = new Map(
    recommendations
      .filter((item) => hasValue(item?.menu_id) && hasValue(item?.reason))
      .map((item) => [String(item.menu_id), String(item.reason).trim()])
  );
  return {
    replyText: hasValue(llmOutput?.reply_text) ? String(llmOutput.reply_text).trim() : '',
    followUpQuestion: hasValue(llmOutput?.follow_up_question) ? String(llmOutput.follow_up_question).trim() : null,
    reasonByMenuId,
  };
};

const buildSingleRecommendation = (candidate, query, llmReasonByMenuId) => {
  const llmReason = llmReasonByMenuId.get(String(candidate.id)) || '';
  const coverage = buildReasonCoverage(candidate, query);
  const reason = !isGenericOnly(llmReason) && coverage.missing.length === 0 ? llmReason.trim() : buildSingleReason(candidate, query);

  return {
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
    reason,
    evidence: [],
    recommendationType: 'single',
    imageUrl: candidate.imageUrl || null,
    map_url: candidate.mapUrl || candidate.googleMapsUrl || null,
    mapUrl: candidate.mapUrl || candidate.googleMapsUrl || null,
    distanceMinutes: candidate.distanceMinutes ?? null,
    distanceMeters: candidate.distanceMeters ?? null,
    distanceKm: candidate.distanceKm ?? null,
    distanceLabel: candidate.distanceLabel || null,
    distanceSource: candidate.distanceSource || null,
    isOpenNow: candidate.isOpenNow === true,
    closesTodayAt: candidate.closesTodayAt || null,
    minutesUntilClose: candidate.minutesUntilClose ?? null,
    isOpenOnArrival: candidate.isOpenOnArrival === true,
    openOnArrivalStatus: candidate.openOnArrivalStatus || null,
    restaurants: buildRestaurantList([candidate]).map((restaurant) => ({
      ...restaurant,
      distanceLabel: candidate.distanceLabel || null,
      distanceMinutes: candidate.distanceMinutes ?? null,
      closesTodayAt: candidate.closesTodayAt || null,
      isOpenOnArrival: candidate.isOpenOnArrival === true,
    })),
    score: candidate.score,
    reasonCoverage: coverage,
  };
};

const buildComboRecommendation = (comboCandidate, query, llmReasonByMenuId) => {
  const comboItems = toArray(comboCandidate.items).length
    ? toArray(comboCandidate.items)
    : [comboCandidate.food, comboCandidate.drink].filter(Boolean);
  const totalPrice = Number(comboItems.reduce((sum, item) => sum + Number(item?.price || 0), 0).toFixed(2));
  const combined = comboItems.map((item) => llmReasonByMenuId.get(String(item?.id))).filter(Boolean).join(' ').trim();
  const comboReason = buildComboReason(comboItems, query, comboCandidate.matchMeta || {});
  const reason = !isGenericOnly(combined) && /\b(combo|pair|together|total|both)\b/i.test(combined)
    ? combined
    : comboReason;
  const comboId = `combo:${comboItems.map((item) => item?.id).filter(Boolean).join(':')}`;
  const comboTitle = comboItems.map((item) => item?.name).filter(Boolean).join(' + ');
  const priceParts = comboItems
    .map((item) => formatPrice(item?.price))
    .filter(Boolean);

  return {
    id: comboId,
    menu_id: comboId,
    title: comboTitle || 'Combo',
    name: comboTitle || 'Combo',
    price: totalPrice,
    price_breakdown: {
      isCombo: true,
      items: comboItems.map((item) => ({
        name: item?.name || 'Item',
        price: Number(item?.price || 0),
      })),
      item1Price: Number(comboItems[0]?.price || 0),
      item2Price: Number(comboItems[1]?.price || 0),
      totalPrice,
      displayText: priceParts.length > 2
        ? `Total: ${formatPrice(totalPrice) || '$0.00'}`
        : priceParts.length > 1
        ? `${priceParts.join(' + ')} = ${formatPrice(totalPrice) || '$0.00'}`
        : formatPrice(totalPrice) || 'Price unavailable',
    },
    restaurant_name: comboItems.map((item) => item?.restaurantName).filter(Boolean).join(' + '),
    restaurantName: comboItems.map((item) => item?.restaurantName).filter(Boolean).join(' + '),
    reason,
    evidence: [],
    recommendationType: 'combo',
    imageUrl: comboItems.find((item) => item?.imageUrl)?.imageUrl || null,
    map_url: comboItems.find((item) => item?.mapUrl || item?.googleMapsUrl)?.mapUrl || comboItems.find((item) => item?.mapUrl || item?.googleMapsUrl)?.googleMapsUrl || null,
    mapUrl: comboItems.find((item) => item?.mapUrl || item?.googleMapsUrl)?.mapUrl || comboItems.find((item) => item?.mapUrl || item?.googleMapsUrl)?.googleMapsUrl || null,
    restaurants: buildRestaurantList(comboItems).map((restaurant) => {
      const source = comboItems.find((item) => item?.restaurantName === restaurant.name) || {};
      return {
        ...restaurant,
        distanceLabel: source.distanceLabel || null,
        distanceMinutes: source.distanceMinutes ?? null,
        closesTodayAt: source.closesTodayAt || null,
        isOpenOnArrival: source.isOpenOnArrival === true,
      };
    }),
    distanceLabel: comboItems.find((item) => item?.distanceLabel)?.distanceLabel || null,
    distanceMinutes: comboItems.find((item) => item?.distanceMinutes !== null && item?.distanceMinutes !== undefined)?.distanceMinutes ?? null,
    closesTodayAt: comboItems.find((item) => item?.closesTodayAt)?.closesTodayAt || null,
    isOpenOnArrival: comboItems.every((item) => item?.isOpenOnArrival === true),
    items: comboItems,
    matchMeta: comboCandidate.matchMeta || null,
  };
};


const uniqueHumanized = (items = []) => [...new Set(toArray(items).map(humanize).filter(Boolean))];

const removeGenericOverlaps = (specificItems = [], genericItems = []) => {
  const specific = uniqueHumanized(specificItems);
  return uniqueHumanized(genericItems).filter((item) =>
    !specific.some((specificItem) => specificItem.includes(item) || item.includes(specificItem))
  );
};

const buildUserNeedLabel = (query = {}) => {
  const proteinTerms = uniqueHumanized(query.requestedProteinTerms);
  const drinkTerms = uniqueHumanized(query.requestedDrinkTerms).filter((item) => item !== 'drink');
  const proteins = proteinTerms.length
    ? proteinTerms
    : uniqueHumanized(query.proteins || query.requestedProteins);
  const foods = removeGenericOverlaps([...proteinTerms, ...drinkTerms], query.requestedFoods);
  const drinks = drinkTerms.length
    ? drinkTerms
    : uniqueHumanized(query.requestedDrinks).filter((item) => item !== 'drink');
  const modifiers = uniqueHumanized(query.modifiers);
  const foodLabel = [...proteins, ...foods].join(' ').trim();
  const drinkLabel = drinks.join(' or ').trim();

  if (foodLabel && drinkLabel) return `${foodLabel} and ${drinkLabel}`.trim();
  if (foodLabel) return foodLabel;
  if (drinkLabel) return drinkLabel;
  if (modifiers.length) return modifiers.join(' or ');
  return '';
};

const formatOptions = (options = []) => options.filter(Boolean).slice(0, 5).join(', ');
const getDrinkOptions = (query = {}) =>
  (query?.lexiconSummary?.commonDrinkTypes || [])
    .filter((type) => type && type !== 'drink')
    .slice(0, 4)
    .map(humanize);
const getFoodOptions = (query = {}) =>
  (query?.lexiconSummary?.commonFoodTypes || [])
    .filter(Boolean)
    .slice(0, 5)
    .map(humanize);

const buildClarificationResponse = (query = {}) => {
  const optionsText = formatOptions(query.clarificationOptions || []);
  const resolvedFoodText = (query.requestedFoods || []).map(humanize).join(' and ');
  const resolvedDrinkText = (query.requestedDrinks || []).map(humanize).join(' and ');
  const needLabel = buildUserNeedLabel(query);

  if (query.clarificationMode === 'greeting') {
    return {
      reply_text: 'Hi, I’m Forkcast. Tell me what you feel like eating, whether you want food, a drink, a combo, or something nearby.',
      recommendations: [],
      follow_up_question: 'What do you feel like eating, like salad, noodles, tea, or a quick nearby lunch?',
    };
  }

  if (query.clarificationMode === 'missing_drink_type') {
    const drinkOptionsText = formatOptions(getDrinkOptions(query));
    return {
      reply_text: `Got it, you want ${needLabel || resolvedFoodText || 'food'} and a drink.` + (query.budgetMentioned ? ` I also picked up your ${formatPrice(query.budget)} ${query.budgetScope === 'total' ? 'total budget' : 'budget'}.` : ''),
      recommendations: [],
      follow_up_question: drinkOptionsText ? `What drink do you want with it? You can say ${drinkOptionsText}.` : 'What drink do you want with it, like lemon tea, coffee, or bubble tea?',
    };
  }

  if (query.clarificationMode === 'comparison_followup') {
    const subjectText = resolvedFoodText || resolvedDrinkText || 'that';
    const comparisonQuestion = optionsText ? `Do you want more options for ${subjectText}, or something different? You can say ${optionsText}.` : `Do you want more options for ${subjectText}, or should I switch to a different food type?`;
    return { reply_text: comparisonQuestion, recommendations: [], follow_up_question: comparisonQuestion };
  }

  if (query.clarificationMode === 'missing_food_type') {
    const foodOptionsText = formatOptions(getFoodOptions(query));
    return {
      reply_text: resolvedDrinkText ? `Got it, you want ${resolvedDrinkText}. I still need the food part.` : 'I can help with that.',
      recommendations: [],
      follow_up_question: foodOptionsText ? `Tell me the food type you want. You can choose ${foodOptionsText}.` : 'Tell me the food type you want, like burger, noodles, or salad.',
    };
  }

  return {
    reply_text: 'I can help, but I need one clearer direction first.',
    recommendations: [],
    follow_up_question: optionsText ? `Are you looking for food, a drink, or both? You can also choose ${optionsText}.` : 'Are you looking for food, a drink, or both?',
  };
};

const buildDecisionFollowUp = (query = {}, recommendations = []) => {
  if (!recommendations.length || query?.behaviorType === 'exploratory_comparison') return null;
  if (query?.budgetMentioned || query?.budgetSource === 'profile') return null;
  if (query?.isComboRequest || query?.intent === 'combo') return null;
  if (query?.wantsNearby || query?.maxWalkingMinutes != null) return null;
  const hasSpecificTarget =
    (query?.requestedFoods || []).length ||
    (query?.requestedDrinks || []).filter((item) => item && item !== 'drink').length ||
    (query?.cuisines || []).length ||
    (query?.modifiers || []).length;
  if (!hasSpecificTarget) return null;
  return 'Want me to narrow these by budget, closer location, or a lighter option?';
};

const ensureCompleteReply = ({ replyText, followUpQuestion, recommendations = [], query, comboCandidate = null }) => {
  const safeReply = typeof replyText === 'string' ? replyText.trim() : '';
  const safeFollowUp = typeof followUpQuestion === 'string' ? followUpQuestion.trim() : '';
  const shouldOverrideLead =
    !safeReply ||
    safeReply.length <= 12 ||
    query?.behaviorType === 'exploratory_comparison' ||
    query?.behaviorType === 'correction_request' ||
    Boolean(buildExactFallbackInfo(query, recommendations));
  if (!shouldOverrideLead && safeReply.length > 12) {
    return { replyText: safeReply, followUpQuestion: safeFollowUp || buildDecisionFollowUp(query, recommendations) };
  }
  if (recommendations.length) {
    const defaultFollowUp = query?.behaviorType === 'exploratory_comparison'
      ? 'Do you want me to sort these by lower price, higher rating, or closer location?'
      : buildDecisionFollowUp(query, recommendations);
    return {
      replyText: buildLeadText({ query, recommendations, isCombo: Boolean(query?.isComboRequest), comboCandidate }),
      followUpQuestion: safeFollowUp || defaultFollowUp,
    };
  }
  if (safeFollowUp) return { replyText: safeFollowUp, followUpQuestion: safeFollowUp };
  const fallbackQuestion = 'Tell me one more detail, like the cuisine, food type, drink, or walking range you want.';
  return { replyText: fallbackQuestion, followUpQuestion: fallbackQuestion };
};

const buildNoMatchResponse = (query = {}) => {
  const drinkLabel = uniqueHumanized(query.requestedDrinkTerms).filter((item) => item !== 'drink')[0] ||
    uniqueHumanized(query.requestedDrinks).filter((item) => item !== 'drink')[0];
  if (query.intent === 'drink' && drinkLabel) {
    return {
      reply_text: buildOpeningAwareNoMatchText(query, drinkLabel),
      recommendations: [],
      follow_up_question: hasOpeningConstraint(query)
        ? 'Do you want me to show the closest similar open option instead?'
        : 'Do you want me to look for tea, coffee, smoothie, or another drink instead?',
    };
  }

  const foodLabel = uniqueHumanized(query.requestedExactDishTerms)[0] || uniqueHumanized(query.requestedFoods)[0];
  if (query.intent === 'food' && foodLabel) {
    return {
      reply_text: buildOpeningAwareNoMatchText(query, foodLabel),
      recommendations: [],
      follow_up_question: hasOpeningConstraint(query)
        ? 'Do you want me to show the closest similar open option instead?'
        : `Do you want me to look for the closest similar ${uniqueHumanized(query.requestedFoods)[0] || 'food'} option instead?`,
    };
  }

  const fallbackQuestion = 'Are you looking for food, a drink, or both?';
  return { reply_text: fallbackQuestion, recommendations: [], follow_up_question: fallbackQuestion };
};

export const composeStructuredResponse = ({ query, topMenuCandidates = [], comboCandidate = null, llmOutput = null }) => {
  const normalizedLlm = normalizeLlmOutput(llmOutput);
  const recommendationLimit = Math.max(1, Math.min(5, Number(query?.desiredRecommendationCount) || 5));
  if (query.shouldClarify) {
    if (query.clarificationMode === 'missing_drink_type' && topMenuCandidates.length) {
      const provisional = topMenuCandidates
        .slice(0, Math.min(2, recommendationLimit))
        .map((candidate) => buildSingleRecommendation(candidate, query, normalizedLlm.reasonByMenuId));
      const base = buildClarificationResponse(query);
      return {
        reply_text: `${base.reply_text} I can already suggest a couple of food options while we lock the drink.`,
        recommendations: provisional,
        follow_up_question: base.follow_up_question,
      };
    }
    return buildClarificationResponse(query);
  }

  if ((toArray(comboCandidate?.items).length > 1) || (comboCandidate?.food && comboCandidate?.drink)) {
    const recommendations = [buildComboRecommendation(comboCandidate, query, normalizedLlm.reasonByMenuId)];
    const completed = ensureCompleteReply({ replyText: normalizedLlm.replyText || buildLeadText({ query, recommendations, isCombo: true, comboCandidate }), followUpQuestion: normalizedLlm.followUpQuestion || null, recommendations, query, comboCandidate });
    return { reply_text: completed.replyText, recommendations, follow_up_question: completed.followUpQuestion };
  }

  if (!topMenuCandidates.length) {
    return buildNoMatchResponse(query);
  }

  const recommendations = topMenuCandidates.slice(0, recommendationLimit).map((candidate) => buildSingleRecommendation(candidate, query, normalizedLlm.reasonByMenuId));
  if (shouldSuppressStrictExactFallback(query, recommendations)) {
    return buildNoMatchResponse(query);
  }
  const completed = ensureCompleteReply({ replyText: normalizedLlm.replyText || buildLeadText({ query, recommendations }), followUpQuestion: normalizedLlm.followUpQuestion || null, recommendations, query });
  return { reply_text: completed.replyText, recommendations, follow_up_question: completed.followUpQuestion };
};
