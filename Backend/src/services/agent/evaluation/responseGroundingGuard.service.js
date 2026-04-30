const toId = (value) => String(value ?? '');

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
  });

  return {
    passed: issues.length === 0,
    issues,
    correctedResponse: response,
  };
};
