/**
 * File responsibility: Build user-facing chat prompts from homepage search context.
 */
export const normalizeDistanceMinutes = (value, fallback = 10) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallback;
  return numeric > 60 ? Math.round(numeric / 100) : numeric;
};

export const normalizeDistanceLabel = (label, value) => {
  if (label && /\bmin\b/i.test(String(label))) return String(label);
  return `Within ${normalizeDistanceMinutes(value)} min`;
};

export const buildSearchPrompt = (searchContext = {}) => {
  if (searchContext?.prompt && String(searchContext.prompt).trim()) {
    return String(searchContext.prompt).trim();
  }

  const minBudget = Number(searchContext?.minBudget);
  const maxBudget = Number(searchContext?.maxBudget ?? searchContext?.budget) || 15;
  const budgetText = Number.isFinite(minBudget) && minBudget > 0 && minBudget < maxBudget
    ? `$${minBudget} to $${maxBudget}`
    : `$${maxBudget}`;
  const cuisineLabel = searchContext?.cuisineLabel || searchContext?.category || searchContext?.cuisine || 'food';
  const distanceLabel =
    searchContext?.distance || searchContext?.distanceLabel
      ? normalizeDistanceLabel(searchContext?.distanceLabel, searchContext?.distance)
      : 'Within 10 min';

  const normalizedDistanceText = String(distanceLabel).toLowerCase();
  const distancePhrase = normalizedDistanceText.includes('within')
    ? normalizedDistanceText
    : `within ${normalizedDistanceText}`;

  return `I have ${budgetText} and want ${cuisineLabel}. Please recommend something ${distancePhrase}.`;
};

export const buildSearchTitle = (searchContext = {}) => {
  const cuisineLabel = searchContext?.cuisineLabel || searchContext?.category || searchContext?.cuisine || 'food';
  const budget = Number(searchContext?.maxBudget ?? searchContext?.budget) || 15;
  return `${cuisineLabel} under $${budget}`;
};
