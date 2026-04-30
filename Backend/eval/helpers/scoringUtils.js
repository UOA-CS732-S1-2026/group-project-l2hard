const normalize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const textIncludesAny = (text = '', terms = []) => {
  const normalizedText = normalize(text);
  return terms.some((term) => normalizedText.includes(normalize(term)));
};

export const countMatches = (text = '', terms = []) => {
  const normalizedText = normalize(text);
  return terms.filter((term) => normalizedText.includes(normalize(term))).length;
};

export const buildRecommendationText = (recommendation = {}) =>
  [
    recommendation?.title,
    recommendation?.restaurantName,
    recommendation?.reason,
    recommendation?.category,
  ]
    .filter(Boolean)
    .join(' ');

export const averageScore = (scores = []) => {
  if (!scores.length) return 0;
  return Number((scores.reduce((sum, value) => sum + value, 0) / scores.length).toFixed(2));
};
