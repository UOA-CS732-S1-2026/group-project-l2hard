import { ACTION_TYPES } from '../actions/actionTypes.js';
import { TOOL_TYPES } from '../tools/toolTypes.js';
import { detectDatasetCountIntent, getLatestUserMessage } from '../../dataset.service.js';
import { parseConversationQuery } from '../../rag/queryParser.service.js';

const getToolsForAction = (actionType) => {
  const base = [TOOL_TYPES.QUERY_UNDERSTANDING];
  switch (actionType) {
    case ACTION_TYPES.ACKNOWLEDGE_MESSAGE:
      return base;
    case ACTION_TYPES.ANSWER_DATASET_COUNT:
      return [...base, TOOL_TYPES.DATASET_COUNT];
    case ACTION_TYPES.ANSWER_OPENING_HOURS:
      return [...base, TOOL_TYPES.DISTANCE_CALCULATOR];
    case ACTION_TYPES.ASK_CLARIFICATION:
      return base;
    case ACTION_TYPES.RECOMMEND_COMBO:
      return [...base, TOOL_TYPES.MENU_RETRIEVAL, TOOL_TYPES.COMBO_BUILDER, TOOL_TYPES.DISTANCE_CALCULATOR, TOOL_TYPES.LLM_GENERATOR, TOOL_TYPES.GROUNDING_GUARD];
    case ACTION_TYPES.HANDLE_CORRECTION:
    case ACTION_TYPES.COMPARE_OPTIONS:
    case ACTION_TYPES.RECOMMEND_FOOD:
    case ACTION_TYPES.RECOMMEND_DRINK:
    case ACTION_TYPES.EXPLAIN_RECOMMENDATION:
      return [...base, TOOL_TYPES.MENU_RETRIEVAL, TOOL_TYPES.DISTANCE_CALCULATOR, TOOL_TYPES.LLM_GENERATOR, TOOL_TYPES.GROUNDING_GUARD];
    default:
      return [...base, TOOL_TYPES.FALLBACK_GENERATOR];
  }
};

const isAcknowledgementMessage = (text = '') =>
  /^(thanks|thank you|thx|ty|cheers|cool|ok|okay|got it|great|nice|sounds good|perfect|awesome|appreciate it)[!.。\s]*$/i.test(String(text || '').trim());

const summarizeActiveConstraints = (query = {}) => Object.entries({
  budget: query.budget != null,
  cuisines: Boolean(query.cuisines?.length),
  foodTerms: Boolean(query.requestedFoods?.length || query.requestedDishTerms?.length),
  drinkTerms: Boolean(query.requestedDrinks?.length),
  excludedTerms: Boolean(query.excludedTerms?.length),
  maxWalkingMinutes: query.maxWalkingMinutes != null,
  nearby: Boolean(query.wantsNearby),
  exactDish: Boolean(query.requestedExactDishTerms?.length),
}).filter(([, active]) => active).map(([name]) => name);

const hasFoodRecommendationSignal = (query = {}) =>
  Boolean(
    query.requestedFoods?.length ||
    query.requestedDishTerms?.length ||
    query.requestedExactDishTerms?.length ||
    query.cuisines?.length ||
    query.proteins?.length ||
    query.broadCategories?.length ||
    query.budget != null ||
    query.wantsNearby
  );

const hasDrinkRecommendationSignal = (query = {}) =>
  Boolean(
    query.requestedDrinks?.length ||
    query.requestedDrinkTerms?.length
  );

const isOpeningHoursStatusQuestion = (query = {}) =>
  query.openingHoursIntent === true &&
  (
    query.hasRestaurantTarget ||
    (
      !query.requestedFoods?.length &&
      !query.requestedDrinks?.length &&
      !query.requestedExactDishTerms?.length &&
      query.budget == null &&
      !query.isComboRequest
    )
  );

const explainActionDecision = ({ query = {}, datasetCountIntent = null, actionType }) => {
  if (actionType === ACTION_TYPES.ACKNOWLEDGE_MESSAGE) return `Detected a short acknowledgement, so ${actionType} responds without making a new recommendation.`;
  if (datasetCountIntent) return `Detected a dataset-count question, so ${actionType} can answer without retrieval.`;
  if (query.behaviorType === 'meta_followup' || query.normalized?.includes('why')) return `Detected a follow-up explanation request, so ${actionType} reuses prior recommendations and includes closing details when requested.`;
  if (isOpeningHoursStatusQuestion(query)) return `Detected a restaurant opening-hours question, so ${actionType} answers shop status and closing times.`;
  if (query.openingHoursIntent && (hasFoodRecommendationSignal(query) || hasDrinkRecommendationSignal(query))) return `Detected food or drink intent with opening-hours constraints, so ${actionType} retrieves menu candidates that are safe on arrival.`;
  if (query.openingHoursIntent) return `Detected a pure opening-hours question, so ${actionType} answers shop status and closing times.`;
  if (query.shouldClarify) return `Query parser marked the request as ambiguous, so ${actionType} asks or provides a provisional clarification.`;
  if (query.behaviorType === 'correction_request' || query.isCorrection) return `Detected a correction or negative constraint, so ${actionType} reranks around the corrected request.`;
  if (query.behaviorType === 'exploratory_comparison' || query.isComparison) return `Detected comparison language, so ${actionType} returns comparable options.`;
  if (query.isComboRequest) return `Detected a food-and-drink combo request, so ${actionType} plans combo building.`;
  if (query.requestedDrinks?.length && !query.requestedFoods?.length) return `Detected a drink-only request, so ${actionType} focuses on drink candidates.`;
  if (hasFoodRecommendationSignal(query) || query.modifiers?.length) return `Detected food, budget, preference, or distance constraints, so ${actionType} retrieves food candidates.`;
  return `No specific menu intent was strong enough, so ${actionType} uses the fallback recommendation path.`;
};

const decideActionType = ({ query, datasetCountIntent }) => {
  if (isAcknowledgementMessage(query.raw || query.normalized)) return ACTION_TYPES.ACKNOWLEDGE_MESSAGE;
  if (datasetCountIntent) return ACTION_TYPES.ANSWER_DATASET_COUNT;
  if (query.behaviorType === 'meta_followup' || query.normalized?.includes('why')) return ACTION_TYPES.EXPLAIN_RECOMMENDATION;
  if (isOpeningHoursStatusQuestion(query)) return ACTION_TYPES.ANSWER_OPENING_HOURS;
  if (query.openingHoursIntent && (hasFoodRecommendationSignal(query) || hasDrinkRecommendationSignal(query))) {
    if (query.requestedDrinks?.length && !hasFoodRecommendationSignal(query)) {
      return ACTION_TYPES.RECOMMEND_DRINK;
    }

    return ACTION_TYPES.RECOMMEND_FOOD;
  }
  if (query.openingHoursIntent) return ACTION_TYPES.ANSWER_OPENING_HOURS;
  if (query.shouldClarify) return ACTION_TYPES.ASK_CLARIFICATION;
  if (query.behaviorType === 'correction_request' || query.isCorrection) return ACTION_TYPES.HANDLE_CORRECTION;
  if (query.behaviorType === 'exploratory_comparison' || query.isComparison) return ACTION_TYPES.COMPARE_OPTIONS;
  if (query.isComboRequest) return ACTION_TYPES.RECOMMEND_COMBO;
  if (query.requestedDrinks?.length && !query.requestedFoods?.length) return ACTION_TYPES.RECOMMEND_DRINK;
  if (hasFoodRecommendationSignal(query) || query.modifiers?.length) return ACTION_TYPES.RECOMMEND_FOOD;
  return ACTION_TYPES.FALLBACK_RESPONSE;
};

export const createPlan = ({ messages = [], dataset } = {}) => {
  const latestUserMessage = getLatestUserMessage(messages);
  const datasetCountIntent = detectDatasetCountIntent(latestUserMessage);
  const query = parseConversationQuery({ latestMessage: latestUserMessage, messages, dataset });
  const actionType = decideActionType({ query, datasetCountIntent });
  const toolsRequired = getToolsForAction(actionType);

  return {
    intent: datasetCountIntent ? `${datasetCountIntent}_count` : query.behaviorType,
    actionType,
    toolsRequired,
    memoryRequired: ['RECENT_CONVERSATION'],
    constraints: {
      budget: query.budget,
      cuisines: query.cuisines,
      foodTerms: query.requestedFoods,
      drinkTerms: query.requestedDrinks,
      excludedTerms: query.excludedTerms,
      maxWalkingMinutes: query.maxWalkingMinutes,
      wantsNearby: query.wantsNearby,
    },
    activeConstraints: summarizeActiveConstraints(query),
    decisionReason: explainActionDecision({ query, datasetCountIntent, actionType }),
    validationPolicy: {
      requireRegisteredAction: true,
      requireKnownTools: true,
      allowOptionalToolWarnings: true,
    },
    shouldClarify: query.shouldClarify,
    query,
    datasetCountIntent,
    reasoningSummary: `Selected ${actionType} from the user's latest request and recent conversation context.`,
  };
};
