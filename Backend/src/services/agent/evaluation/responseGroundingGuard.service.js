const toId = (value) => String(value ?? '');

const UNSUPPORTED_CLAIM_PATTERNS = [
  { pattern: /\b(best seller|bestseller|popular|most popular)\b/i, label: 'popularity' },
  { pattern: /\b(healthy|healthiest|clean eating|diet friendly)\b/i, label: 'health' },
  { pattern: /\b(best value|great value|value for money)\b/i, label: 'value' },
];

const findUnsupportedClaims = (text = '') =>
  UNSUPPORTED_CLAIM_PATTERNS
    .filter(({ pattern }) => pattern.test(String(text || '')))
    .map(({ label }) => label);

const stripUnsupportedClaims = (text = '') =>
  UNSUPPORTED_CLAIM_PATTERNS.reduce(
    (current, { pattern, label }) =>
      current.replace(pattern, label === 'health' ? 'matching your request' : 'available'),
    String(text || '')
  ).replace(/\s+/g, ' ').trim();

const correctRecommendation = (recommendation = {}, source = null) => {
  if (!source) return null;
  return {
    ...recommendation,
    price: source.price ?? recommendation.price,
    restaurantName: source.restaurantName || recommendation.restaurantName,
    restaurant_name: source.restaurantName || recommendation.restaurant_name,
    reason: stripUnsupportedClaims(recommendation.reason),
  };
};

export const runResponseGroundingGuard = ({ response = {}, candidates = [], comboCandidate = null } = {}) => {
  const candidateMap = new Map(candidates.map((item) => [toId(item.id || item.menu_id), item]));
  const comboItems = Array.isArray(comboCandidate?.items) && comboCandidate.items.length
    ? comboCandidate.items
    : [comboCandidate?.food, comboCandidate?.drink].filter(Boolean);
  comboItems.forEach((item) => {
    if (item?.id) candidateMap.set(toId(item.id), item);
  });
  if (comboItems.length > 1) {
    const comboId = `combo:${comboItems.map((item) => item?.id).filter(Boolean).join(':')}`;
    const comboRestaurantName = comboItems.map((item) => item?.restaurantName).filter(Boolean).join(' + ');
    const comboPrice = Number(comboItems.reduce((sum, item) => sum + Number(item?.price || 0), 0).toFixed(2));
    candidateMap.set(comboId, {
      id: comboId,
      price: comboPrice,
      restaurantName: comboRestaurantName,
    });
  }

  const issues = [];
  let corrected = false;
  const recommendations = Array.isArray(response.recommendations) ? response.recommendations : [];
  const correctedRecommendations = [];

  recommendations.forEach((recommendation) => {
    const id = toId(recommendation.menu_id || recommendation.id);
    const source = candidateMap.get(id);
    if (!source) {
      issues.push(`Recommendation ${id || '(missing id)'} is not in retrieved candidates.`);
      corrected = true;
      return;
    }

    let recommendationCorrected = false;
    if (recommendation.price != null && Number(recommendation.price) !== Number(source.price)) {
      issues.push(`Recommendation ${id} has a price that does not match the dataset.`);
      recommendationCorrected = true;
    }

    if (recommendation.restaurantName && source.restaurantName && recommendation.restaurantName !== source.restaurantName) {
      issues.push(`Recommendation ${id} has a restaurant name that does not match the dataset.`);
      recommendationCorrected = true;
    }

    findUnsupportedClaims(recommendation.reason).forEach((claim) => {
      issues.push(`Recommendation ${id} reason includes an unsupported ${claim} claim.`);
      recommendationCorrected = true;
    });

    corrected = corrected || recommendationCorrected;
    correctedRecommendations.push(recommendationCorrected ? correctRecommendation(recommendation, source) : recommendation);
  });

  findUnsupportedClaims(response.reply_text).forEach((claim) => {
    issues.push(`Reply text includes an unsupported ${claim} claim.`);
    corrected = true;
  });

  const correctedResponse = {
    ...response,
    reply_text: stripUnsupportedClaims(response.reply_text),
    recommendations: correctedRecommendations,
  };

  return {
    passed: issues.length === 0,
    issues,
    corrected,
    correctedResponse,
  };
};
