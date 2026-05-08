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

export const runResponseGroundingGuard = ({ response = {}, candidates = [], comboCandidate = null } = {}) => {
  const candidateMap = new Map(candidates.map((item) => [toId(item.id || item.menu_id), item]));
  if (comboCandidate?.food) candidateMap.set(toId(comboCandidate.food.id), comboCandidate.food);
  if (comboCandidate?.drink) candidateMap.set(toId(comboCandidate.drink.id), comboCandidate.drink);

  const issues = [];
  const recommendations = Array.isArray(response.recommendations) ? response.recommendations : [];

  recommendations.forEach((recommendation) => {
    const id = toId(recommendation.menu_id || recommendation.id);
    const source = candidateMap.get(id);
    if (!source) {
      issues.push(`Recommendation ${id || '(missing id)'} is not in retrieved candidates.`);
      return;
    }

    if (recommendation.price != null && Number(recommendation.price) !== Number(source.price)) {
      issues.push(`Recommendation ${id} has a price that does not match the dataset.`);
    }

    if (recommendation.restaurantName && source.restaurantName && recommendation.restaurantName !== source.restaurantName) {
      issues.push(`Recommendation ${id} has a restaurant name that does not match the dataset.`);
    }

    findUnsupportedClaims(recommendation.reason).forEach((claim) => {
      issues.push(`Recommendation ${id} reason includes an unsupported ${claim} claim.`);
    });
  });

  findUnsupportedClaims(response.reply_text).forEach((claim) => {
    issues.push(`Reply text includes an unsupported ${claim} claim.`);
  });

  return {
    passed: issues.length === 0,
    issues,
    correctedResponse: response,
  };
};
