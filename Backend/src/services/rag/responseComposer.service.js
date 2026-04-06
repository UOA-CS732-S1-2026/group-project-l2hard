const formatPrice = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return `$${number.toFixed(2)}`;
};

const hasValue = (value) => value !== null && value !== undefined && value !== '';

const buildFoodReason = (candidate, query) => {
  const parts = [];
  const lowerName = String(candidate?.name || '').toLowerCase();
  const price = formatPrice(candidate?.price);

  const matchedFoods = (query.requestedFoods || []).filter((term) => lowerName.includes(term));
  const matchedDrinks = (query.requestedDrinks || []).filter((term) => lowerName.includes(term));

  if (matchedFoods.length > 0) {
    parts.push(`it matches your ${matchedFoods.join(', ')} request`);
  }

  if (matchedDrinks.length > 0) {
    parts.push(`it also covers your ${matchedDrinks.join(', ')} request`);
  }

  if (hasValue(query.budget) && hasValue(candidate?.price) && Number(candidate.price) <= Number(query.budget)) {
    parts.push(`it stays within your ${formatPrice(query.budget)} budget`);
  }

  if (Number(candidate?.rating) >= 4) {
    parts.push(`${candidate.restaurantName || 'the restaurant'} also has a strong rating`);
  }

  if (!parts.length) {
    parts.push('it is one of the closest matches I could find');
  }

  return `${parts.join(', ')}.`;
};

const buildComboReason = (foodCandidate, drinkCandidate, query) => {
  const foodPrice = Number(foodCandidate?.price || 0);
  const drinkPrice = Number(drinkCandidate?.price || 0);
  const total = foodPrice + drinkPrice;

  const parts = [];

  if (foodCandidate?.name) {
    parts.push(`${foodCandidate.name} covers your food request`);
  }

  if (drinkCandidate?.name) {
    parts.push(`${drinkCandidate.name} covers your drink request`);
  }

  if (hasValue(query.budget) && Number.isFinite(total) && total <= Number(query.budget)) {
    parts.push(`together they stay within your ${formatPrice(query.budget)} budget`);
  }

  return `${parts.join(', ')}.`;
};

export const composeStructuredResponse = ({
  query,
  topMenuCandidates = [],
  comboCandidate = null,
}) => {
  if (query.shouldAskBudget) {
    return {
      reply_text: 'I can help narrow it down. What budget do you have in mind?',
      recommendations: [],
      follow_up_question: 'What price range are you aiming for?',
    };
  }

  if (comboCandidate?.food && comboCandidate?.drink) {
    const totalPrice = Number(comboCandidate.food.price || 0) + Number(comboCandidate.drink.price || 0);

    return {
      reply_text: 'I found a food and drink pairing that fits your request.',
      recommendations: [
        {
          id: `combo:${comboCandidate.food.id}:${comboCandidate.drink.id}`,
          name: `${comboCandidate.food.name} + ${comboCandidate.drink.name}`,
          price: totalPrice,
          restaurantName: comboCandidate.food.restaurantName || comboCandidate.drink.restaurantName || '',
          reason: buildComboReason(comboCandidate.food, comboCandidate.drink, query),
          evidence: [
            `Food: ${comboCandidate.food.name}`,
            `Drink: ${comboCandidate.drink.name}`,
            `Total: ${formatPrice(totalPrice)}`,
          ],
          recommendationType: 'combo',
          items: [comboCandidate.food, comboCandidate.drink],
          imageUrl: comboCandidate.food.imageUrl || comboCandidate.drink.imageUrl || null,
          mapUrl: comboCandidate.food.mapUrl || comboCandidate.drink.mapUrl || null,
        },
      ],
      follow_up_question: null,
    };
  }

  if (!topMenuCandidates.length) {
    return {
      reply_text: 'I could not find a strong match yet.',
      recommendations: [],
      follow_up_question: query.budget
        ? 'Try adding a cuisine, food type, or drink preference.'
        : 'Try adding your budget, food type, or drink preference.',
    };
  }

  const recommendations = topMenuCandidates.slice(0, 5).map((candidate) => ({
    id: candidate.id,
    name: candidate.name,
    price: candidate.price,
    restaurantName: candidate.restaurantName,
    reason: buildFoodReason(candidate, query),
    evidence: candidate.evidence || [],
    recommendationType: 'single',
    imageUrl: candidate.imageUrl || null,
    mapUrl: candidate.mapUrl || null,
    score: candidate.score,
  }));

  return {
    reply_text: `I found ${recommendations.length} options that fit your request.`,
    recommendations,
    follow_up_question: null,
  };
};