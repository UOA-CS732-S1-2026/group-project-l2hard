const normalize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const textIncludesAny = (text = '', terms = []) => {
  const normalizedText = ` ${normalize(text)} `;
  return terms.some((term) => {
    const normalizedTerm = normalize(term);
    if (!normalizedTerm) return false;
    return normalizedText.includes(` ${normalizedTerm} `);
  });
};

export const countMatches = (text = '', terms = []) => {
  const normalizedText = ` ${normalize(text)} `;
  return terms.filter((term) => {
    const normalizedTerm = normalize(term);
    if (!normalizedTerm) return false;
    return normalizedText.includes(` ${normalizedTerm} `);
  }).length;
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

export const buildRecommendationItemText = (recommendation = {}) =>
  [
    recommendation?.title,
    recommendation?.restaurantName,
    recommendation?.category,
  ]
    .filter(Boolean)
    .join(' ');

export const averageScore = (scores = []) => {
  if (!scores.length) return 0;
  return Number((scores.reduce((sum, value) => sum + value, 0) / scores.length).toFixed(2));
};
