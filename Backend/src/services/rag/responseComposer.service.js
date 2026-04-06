const formatCurrency = (value) => (Number.isFinite(Number(value)) ? Number(value) : null);
const cleanEvidence = (value = '') => String(value || '').replace(/\s+/g, ' ').trim();

const buildRestaurantSupport = (candidate = {}) => {
  const parts = [];
  if (candidate.restaurantName) parts.push(candidate.restaurantName);
  if (Number(candidate.rating) >= 4) parts.push('has a strong rating');
  if (candidate.address) parts.push(`is at ${candidate.address}`);
  return parts.join(', ');
};

const buildGroundedReason = (candidate = {}, query = {}) => {
  const foodReasons = [];
  if (query.proteins?.length && candidate.proteinTags?.some((tag) => query.proteins.includes(tag))) {
    foodReasons.push(`it matches your ${query.proteins.join('/')} request`);
  }
  if (query.dish_types?.length && candidate.dishTypes?.some((type) => query.dish_types.includes(type)) || candidate.primaryDishType && query.dish_types?.includes(candidate.primaryDishType)) {
    foodReasons.push(`the ${candidate.primaryDishType || candidate.dishTypes?.[0]} style fits what you asked for`);
  }
  if (query.budget != null && Number.isFinite(Number(candidate.price)) && Number(candidate.price) <= query.budget) {
    foodReasons.push(`it stays within your $${query.budget} budget`);
  }
  if (query.cuisines?.length && query.cuisines.some((item) => (candidate.restaurantCuisineTypes || []).map((x) => String(x).toLowerCase()).includes(item))) {
    foodReasons.push(`it lines up with the ${query.cuisines[0]} style you mentioned`);
  }
  if (candidate.isSide) foodReasons.push('this is a side-style option rather than a full main dish');
  if (!foodReasons.length) foodReasons.push('it is one of the closest grounded matches in the current menu data');

  const restaurantSupport = buildRestaurantSupport(candidate);
  return `${foodReasons.slice(0, 2).join(' and ')}. ${restaurantSupport}.`;
};

export const composeStructuredResponse = ({ query, retrievalResult, llmOutput }) => {
  if (query.shouldAskBudget) {
    return {
      reply_text: 'I can help narrow it down. What budget do you have in mind?',
      recommendations: [],
      follow_up_question: 'What price range are you aiming for?',
    };
  }

  const explanationsByMenuId = new Map((llmOutput?.recommendations || []).map((item) => [String(item.menu_id), item.reason]));

  const recommendations = (retrievalResult.topMenuCandidates || []).map((candidate) => ({
    type: 'menu_item',
    menu_id: candidate.id,
    restaurant_id: candidate.restaurantId,
    title: candidate.name,
    restaurant_name: candidate.restaurantName,
    price: formatCurrency(candidate.price),
    reason: explanationsByMenuId.get(String(candidate.id)) || buildGroundedReason(candidate, query),
    map_url: candidate.googleMapsUrl || null,
    score: Number(candidate.score.toFixed(4)),
    evidence: (retrievalResult.supportingChunks || [])
      .filter((chunk) => chunk.metadata?.menuId === candidate.id)
      .slice(0, 2)
      .map((chunk) => cleanEvidence(chunk.content)),
  }));

  return {
    reply_text: llmOutput?.reply_text || (recommendations.length ? `I found ${recommendations.length} options that fit your request.` : 'I could not find a strong match yet.'),
    recommendations,
    follow_up_question: llmOutput?.follow_up_question || null,
  };
};
