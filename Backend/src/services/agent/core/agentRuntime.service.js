import { buildDatasetCountReply } from '../../dataset.service.js';
import { getStructuredChatReply } from '../../forkcast-ai.service.js';
import { ACTION_TYPES } from '../actions/actionTypes.js';
import { TOOL_TYPES } from '../tools/toolTypes.js';
import { createPlan } from '../planning/planner.service.js';
import { validatePlan } from '../planning/planValidator.js';
import { createAgentTrace } from '../trace/agentTrace.service.js';
import { runResponseGroundingGuard } from '../evaluation/responseGroundingGuard.service.js';
import { saveAgentConversationTurn } from '../memory/conversationMemory.service.js';
import { savePreferenceMemory } from '../memory/preferenceMemory.service.js';

const latestUserText = (messages = []) => [...messages].reverse().find((message) => message.role === 'user')?.content || '';

const isObjectIdLike = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));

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
  if (latestUserMessage?.referencedRecommendation) {
    return [latestUserMessage.referencedRecommendation];
  }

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

  return {
    reply_text: `${title} was the ${getOrdinalLabel(targetIndex)} pick because it matched the request from the previous turn.${reasonText}${priceText}${distanceText}${restaurantText}`.replace(/\s+/g, ' ').trim(),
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

  if (recommendation.reason) {
    conditions.push(`its card reason was: ${recommendation.reason}`);
  }

  const uniqueConditions = [...new Set(conditions)].slice(0, 4);
  const conditionText = uniqueConditions.length
    ? uniqueConditions.join('; ')
    : 'it was the closest match from the available menu data for your previous request';

  return {
    reply_text: `I recommended ${title} as the ${getOrdinalLabel(targetIndex)} option based on these conditions: ${conditionText}.`,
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
      recommendationType: 'single',
    },
    targetIndex,
    query,
  });

const schedulePreferenceMemorySave = ({ userId, query }) => {
  if (!userId) return;

  savePreferenceMemory({ userId, query }).catch((error) => {
    console.warn('Agent background preference memory save failed:', error?.message || error);
  });
};

const buildAiMeta = ({ plan, trace, providerUsed = false, groundingResult, memoryResult, preferenceResult, response }) => ({
  traceId: trace.traceId,
  intent: plan.intent,
  actionType: plan.actionType,
  toolsUsed: plan.toolsRequired,
  memoryUsed: {
    recentConversation: true,
    persistentConversation: Boolean(memoryResult?.saved),
    preferenceMemory: Boolean(preferenceResult?.saved),
  },
  planSummary: plan.reasoningSummary,
  providerUsed: providerUsed ? 'deepseek' : 'deterministic_fallback',
  groundingPassed: groundingResult?.passed ?? true,
  groundingIssues: groundingResult?.issues || [],
  latencyMs: {
    total: trace.totalMs,
  },
  recommendationCount: response?.recommendations?.length || 0,
});

export const runForkcastAgent = async ({ messages = [], dataset, debug = false, userLocation = null, preferenceProfile = null, userId = null, sessionId = null, providerOverride = null } = {}) => {
  const plan = createPlan({ messages });
  const validation = validatePlan(plan);
  const trace = createAgentTrace({ plan });
  trace.mark('plan_created', { actionType: plan.actionType, toolsRequired: plan.toolsRequired });

  if (!validation.valid) {
    const response = {
      reply_text: 'I could not plan this request clearly. Can you rephrase what you want to eat or drink?',
      recommendations: [],
      follow_up_question: 'Can you rephrase what you want to eat or drink?',
    };
    const finishedTrace = trace.finish({ validation });
    return { ...response, aiMeta: buildAiMeta({ plan, trace: finishedTrace, response }) };
  }

  let response;
  let evalArtifacts = null;

  if (plan.actionType === ACTION_TYPES.ANSWER_DATASET_COUNT) {
    trace.mark('dataset_count_start');
    response = {
      reply_text: buildDatasetCountReply(dataset, plan.datasetCountIntent),
      recommendations: [],
      follow_up_question: null,
    };
    evalArtifacts = {
      query: plan.query,
      topMenuCandidates: [],
      comboCandidate: null,
      providerUsed: false,
    };
    trace.mark('dataset_count_end');
  } else if (plan.actionType === ACTION_TYPES.EXPLAIN_RECOMMENDATION) {
    const targetIndex = getOrdinalIndex(latestUserText(messages));
    const explanation = buildRecommendationExplanation({ messages, latestMessage: latestUserText(messages) });
    if (explanation) {
      response = explanation;
      evalArtifacts = {
        query: plan.query,
        topMenuCandidates: [],
        comboCandidate: null,
        providerUsed: false,
      };
      trace.mark('explain_previous_recommendation');
    } else {
      trace.mark('explain_retrieval_start');
      const retrievalResponse = await getStructuredChatReply({
        messages,
        dataset,
        debug,
        returnEvalArtifacts: true,
        providerOverride,
        userLocation,
        preferenceProfile,
      });
      evalArtifacts = retrievalResponse.eval || null;
      const candidates = evalArtifacts?.topMenuCandidates || [];
      const candidate = candidates[Math.min(targetIndex, Math.max(candidates.length - 1, 0))];
      response = candidate
        ? buildExplanationFromRetrievedCandidate({ candidate, targetIndex, query: plan.query })
        : {
            reply_text: 'I chose the first option because it was the closest match to the conditions in your previous request, such as food type, price, and nearby/campus fit.',
            recommendations: [],
            follow_up_question: null,
          };
      trace.mark('explain_retrieval_end', { explainedFromCandidate: Boolean(candidate) });
    }
  } else {
    trace.mark('structured_reply_start');
    response = await getStructuredChatReply({
      messages,
      dataset,
      debug,
      returnEvalArtifacts: true,
      providerOverride,
      userLocation,
      preferenceProfile,
    });
    evalArtifacts = response.eval || null;
    delete response.eval;
    trace.mark('structured_reply_end', { recommendationCount: response.recommendations?.length || 0 });
  }

  if (!response) {
    trace.mark('structured_reply_start');
    response = await getStructuredChatReply({
      messages,
      dataset,
      debug,
      returnEvalArtifacts: true,
      providerOverride,
      userLocation,
      preferenceProfile,
    });
    evalArtifacts = response.eval || null;
    delete response.eval;
    trace.mark('structured_reply_end', { recommendationCount: response.recommendations?.length || 0 });
  }

  const groundingResult = runResponseGroundingGuard({
    response,
    candidates: evalArtifacts?.topMenuCandidates || [],
    comboCandidate: evalArtifacts?.comboCandidate || null,
  });
  trace.mark('grounding_guard_checked', { passed: groundingResult.passed });

  const agentMeta = {
    actionType: plan.actionType,
    toolsUsed: plan.toolsRequired,
    planSummary: plan.reasoningSummary,
    retrievalCandidateIds: (evalArtifacts?.topMenuCandidates || []).map((item) => String(item.id)),
    providerUsed: evalArtifacts?.providerUsed ? 'deepseek' : 'deterministic_fallback',
  };
  let memoryResult = { saved: false };
  const preferenceResult = { saved: Boolean(userId), pending: Boolean(userId) };
  trace.mark('memory_save_started', { conversation: Boolean(userId), preference: preferenceResult });

  if (userId) {
    memoryResult = await saveAgentConversationTurn({
      userId,
      sessionId,
      userMessage: latestUserText(messages),
      assistantResponse: response,
      agentMeta,
    });
  }

  if (userId) {
    schedulePreferenceMemorySave({ userId, query: plan.query });
  }

  const finishedTrace = trace.finish({
    providerUsed: evalArtifacts?.providerUsed || false,
    actionType: plan.actionType,
    toolsUsed: plan.toolsRequired,
  });

  response.conversationId = memoryResult?.conversationId || (isObjectIdLike(sessionId) ? String(sessionId) : null);
  response.aiMeta = buildAiMeta({
    plan,
    trace: finishedTrace,
    providerUsed: evalArtifacts?.providerUsed || false,
    groundingResult,
    memoryResult,
    preferenceResult,
    response,
  });

  if (debug) {
    response.agentTrace = finishedTrace;
    response.evalArtifacts = evalArtifacts;
  }

  return response;
};

export { TOOL_TYPES };
