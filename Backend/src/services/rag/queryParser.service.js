const tokenize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s$]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const findBudget = (message = '') => {
  const budgetMatch = String(message || '').match(/\$?\s*(\d+(?:\.\d{1,2})?)/);
  return budgetMatch ? Number(budgetMatch[1]) : null;
};

const buildIntent = (tokens = []) => {
  const tokenSet = new Set(tokens);
  const drinkSignals = ['drink', 'tea', 'coffee', 'boba', 'smoothie', 'juice'];
  const foodSignals = ['food', 'meal', 'lunch', 'dinner', 'rice', 'noodle', 'pasta', 'pizza', 'burger'];

  const wantsDrink = drinkSignals.some((signal) => tokenSet.has(signal));
  const wantsFood = foodSignals.some((signal) => tokenSet.has(signal));

  if (wantsDrink && !wantsFood) return 'drink';
  if (wantsFood && !wantsDrink) return 'food';
  return 'either';
};

export const parseQuery = (message = '') => {
  const tokens = tokenize(message);
  const keywords = [...new Set(tokens)].filter((token) => token.length > 2 && !/^\d+$/.test(token));
  const budget = findBudget(message);
  const intent = buildIntent(tokens);

  return {
    raw: message,
    tokens,
    keywords,
    budget,
    intent,
    wantsCheap: keywords.some((keyword) => ['cheap', 'budget', 'affordable', 'student'].includes(keyword)),
    wantsHighRated: keywords.some((keyword) => ['best', 'top', 'popular', 'rating', 'rated'].includes(keyword)),
    shouldAskBudget: !budget && keywords.length <= 3,
  };
};
