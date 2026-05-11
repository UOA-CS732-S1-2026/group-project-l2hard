import { TOOL_TYPES } from '../tools/toolTypes.js';
import { formatMinutesUntilClose } from '../../openingHours.service.js';

const latestUserText = (messages = []) => [...messages].reverse().find((message) => message.role === 'user')?.content || '';

const getOrdinalIndex = (text = '') => {
  const normalized = String(text || '').toLowerCase();
  if (/\b(second|2nd|number two|option 2)\b/.test(normalized)) return 1;
  if (/\b(third|3rd|number three|option 3)\b/.test(normalized)) return 2;
  if (/\b(fourth|4th|number four|option 4)\b/.test(normalized)) return 3;
  if (/\b(fifth|5th|number five|option 5)\b/.test(normalized)) return 4;
  return 0;
};

const getOrdinalLabel = (index = 0) => ['first', 'second', 'third', 'fourth', 'fifth'][index] || 'selected';

const getPreviousRecommendations = (messages = []) => {
  const latestUserMessage = [...messages].reverse().find((message) => message.role === 'user');
  if (latestUserMessage?.referencedRecommendation) return [latestUserMessage.referencedRecommendation];

  const previousAssistantMessage = [...messages]
    .reverse()
    .find((message) =>
      (message.role === 'assistant' || message.role === 'model') &&
      Array.isArray(message.structuredContent?.recommendations) &&
      message.structuredContent.recommendations.length
    );

  return previousAssistantMessage?.structuredContent?.recommendations || [];
};

const formatPrice = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? `$${numeric.toFixed(2)}` : null;
};

const asksAboutClosing = (text = '') => /\b(how long|close|closes|closing|until|before it closes|time left)\b/i.test(String(text || ''));

const getClosingSource = (target = {}) => {
  const restaurantSources = Array.isArray(target.restaurants) ? target.restaurants : [];
  return [target, ...restaurantSources].find((item) =>
    item?.closesTodayAt || item?.minutesUntilClose != null || item?.openOnArrivalStatus?.minutesUntilClose != null
  ) || target;
};

const buildClosingText = (target = {}, latestMessage = '') => {
  if (!asksAboutClosing(latestMessage)) return '';

  const source = getClosingSource(target);
  const closesAt = source?.closesTodayAt || source?.closingTime || source?.closesAt || null;
  const minutesUntilClose = source?.minutesUntilClose ?? source?.openOnArrivalStatus?.minutesUntilClose ?? null;
  const remainingText = formatMinutesUntilClose(minutesUntilClose);

  if (closesAt && remainingText) return ` It closes at ${closesAt}, so you have about ${remainingText} left.`;
  if (closesAt) return ` It closes at ${closesAt}.`;
  if (remainingText) return ` You have about ${remainingText} before it closes.`;
  return ' I do not have a reliable closing time for that restaurant in the current data.';
};

const buildRecommendationExplanation = ({ messages = [], latestMessage = '' } = {}) => {
  const recommendations = getPreviousRecommendations(messages);
  if (!recommendations.length) return null;

  const targetIndex = Math.min(getOrdinalIndex(latestMessage), recommendations.length - 1);
  const target = recommendations[targetIndex];
  if (!target) return null;

  const title = target.title || target.name || 'that option';
  const reason = String(target.reason || '').trim();
  const price = formatPrice(target.price || target.price_breakdown?.totalPrice);
  const restaurantNames = Array.isArray(target.restaurants) && target.restaurants.length
    ? target.restaurants.map((item) => item?.name).filter(Boolean)
    : [target.restaurantName || target.restaurant_name].filter(Boolean);
  const restaurantText = restaurantNames.length ? ` You can get it from ${restaurantNames.join(' and ')}.` : '';
  const priceText = price ? ` It is priced at ${price}.` : '';
  const distanceText = target.distanceLabel ? ` ${target.distanceLabel}.` : '';
  const reasonText = reason ? ` The main reason is: ${reason}` : '';
  const closingText = buildClosingText(target, latestMessage);

  return {
    reply_text: `${title} was the ${getOrdinalLabel(targetIndex)} pick because it matched the request from the previous turn.${reasonText}${priceText}${distanceText}${closingText}${restaurantText}`.replace(/\s+/g, ' ').trim(),
    recommendations: [],
    follow_up_question: null,
  };
};

const buildExplanationFromRecommendation = ({ recommendation = {}, targetIndex = 0, query = {} } = {}) => {
  const title = recommendation.title || recommendation.name || 'that option';
  const conditions = [];
  const price = formatPrice(recommendation.price || recommendation.price_breakdown?.totalPrice);
  const budget = formatPrice(query.budget);

  if (query.modifiers?.includes('cheap') || query.budget != null) {
    conditions.push(price && budget ? `the ${price} price fit your ${budget} target` : price ? `the ${price} price looked like a cheaper option` : 'it fit the price direction you gave');
  }

  if (query.wantsNearby || query.maxWalkingMinutes || recommendation.distanceLabel) {
    conditions.push(recommendation.distanceLabel ? `it was close by at ${recommendation.distanceLabel}` : 'it matched the nearby/campus direction');
  }

  const text = [
    recommendation.title,
    recommendation.name,
    recommendation.reason,
    recommendation.recommendationType,
  ].filter(Boolean).join(' ').toLowerCase();

  if (query.wantsFood || query.broadCategory === 'meal' || /\b(lunch|meal|burger|rice|noodle|salad|food)\b/.test(query.conversationContext || '')) {
    conditions.push(/\b(burger|rice|noodle|salad|meal|lunch|food|main)\b/.test(text)
      ? 'it matched the lunch/meal type you asked for'
      : 'it was one of the closest meal-style matches');
  }

  if (recommendation.reason) conditions.push(`its card reason was: ${recommendation.reason}`);
  const closingText = buildClosingText(recommendation, query.raw || query.normalized || '');

  const uniqueConditions = [...new Set(conditions)].slice(0, 4);
  const conditionText = uniqueConditions.length
    ? uniqueConditions.join('; ')
    : 'it was the closest match from the available menu data for your previous request';

  return {
    reply_text: `I recommended ${title} as the ${getOrdinalLabel(targetIndex)} option based on these conditions: ${conditionText}.${closingText}`,
    recommendations: [],
    follow_up_question: null,
  };
};

const buildExplanationFromRetrievedCandidate = ({ candidate = {}, targetIndex = 0, query = {} } = {}) =>
  buildExplanationFromRecommendation({
    recommendation: {
      title: candidate.name,
      name: candidate.name,
      price: candidate.price,
      restaurantName: candidate.restaurantName,
      reason: candidate.reason,
      distanceLabel: candidate.distanceLabel,
      closesTodayAt: candidate.closesTodayAt || null,
      minutesUntilClose: candidate.minutesUntilClose ?? null,
      openOnArrivalStatus: candidate.openOnArrivalStatus || null,
      recommendationType: 'single',
    },
    targetIndex,
    query,
  });

export async function execute(context = {}, plan = {}) {
  const latestMessage = latestUserText(context.messages);
  const targetIndex = getOrdinalIndex(latestMessage);
  const explanation = buildRecommendationExplanation({ messages: context.messages, latestMessage });

  if (explanation) {
    return {
      response: explanation,
      evalArtifacts: {
        query: plan.query,
        topMenuCandidates: [],
        comboCandidate: null,
        providerUsed: false,
      },
      actionMeta: {
        actionType: plan.actionType,
        dispatchedByRegistry: true,
        source: 'previous_recommendation',
        toolsInvoked: [],
      },
    };
  }

  const result = await context.tools.execute(TOOL_TYPES.LLM_GENERATOR, { plan });
  const evalArtifacts = result.output?.evalArtifacts || null;
  const candidates = evalArtifacts?.topMenuCandidates || [];
  const candidate = candidates[Math.min(targetIndex, Math.max(candidates.length - 1, 0))];
  const response = candidate
    ? buildExplanationFromRetrievedCandidate({ candidate, targetIndex, query: plan.query })
    : {
        reply_text: 'I chose the first option because it was the closest match to the conditions in your previous request, such as food type, price, and nearby/campus fit.',
        recommendations: [],
        follow_up_question: null,
      };

  return {
    response,
    evalArtifacts,
    actionMeta: {
      actionType: plan.actionType,
      dispatchedByRegistry: true,
      source: candidate ? 'retrieved_candidate' : 'fallback_explanation',
      toolsInvoked: [TOOL_TYPES.LLM_GENERATOR],
    },
  };
}
