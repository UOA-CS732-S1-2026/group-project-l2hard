const formatCurrency = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : null;

const scoreToReasonTag = (score) => {
  if (score >= 10) return 'Strong match';
  if (score >= 7) return 'Good fit';
  return 'Relevant option';
};

export const composeStructuredResponse = ({
  query,
  retrievalResult,
  llmOutput,
}) => {
  if (query.shouldAskBudget) {
    return {
      reply_text: 'I can help with that.',
      recommendations: [],
      follow_up_question: 'What price range are you aiming for?',
    };
  }

  const explanationsByMenuId = new Map(
    (llmOutput?.recommendations || []).map((item) => [String(item.menu_id), item.reason])
  );

  const recommendations = (retrievalResult.topMenuCandidates || []).map((candidate) => ({
    type: 'menu_item',
    menu_id: candidate.id,
    restaurant_id: candidate.restaurantId,
    title: candidate.name,
    restaurant_name: candidate.restaurantName,
    price: formatCurrency(candidate.price),
    reason:
      explanationsByMenuId.get(String(candidate.id)) ||
      `${scoreToReasonTag(candidate.score)} for "${query.raw}".`,
    map_url: candidate.googleMapsUrl || null,
    score: Number(candidate.score.toFixed(4)),
    evidence: (retrievalResult.supportingChunks || [])
      .filter((chunk) => chunk.metadata?.menuId === candidate.id)
      .slice(0, 2)
      .map((chunk) => chunk.content),
  }));

  return {
    reply_text:
      llmOutput?.reply_text ||
      (recommendations.length
        ? `I found ${recommendations.length} solid food options for you.`
        : 'I could not find a strong match, but I can keep narrowing it down.'),
    recommendations,
    follow_up_question: llmOutput?.follow_up_question || null,
  };
};
