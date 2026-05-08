import { ACTION_TYPES } from '../actions/actionTypes.js';
import { TOOL_TYPES } from '../tools/toolTypes.js';
import { detectDatasetCountIntent, getLatestUserMessage } from '../../dataset.service.js';
import { parseConversationQuery } from '../../rag/queryParser.service.js';

const getToolsForAction = (actionType) => {
  const base = [TOOL_TYPES.QUERY_UNDERSTANDING];
  switch (actionType) {
    case ACTION_TYPES.ANSWER_DATASET_COUNT:
      return [...base, TOOL_TYPES.DATASET_COUNT];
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

const decideActionType = ({ query, datasetCountIntent }) => {
  if (datasetCountIntent) return ACTION_TYPES.ANSWER_DATASET_COUNT;
  if (query.behaviorType === 'meta_followup' || query.normalized?.includes('why')) return ACTION_TYPES.EXPLAIN_RECOMMENDATION;
  if (query.shouldClarify) return ACTION_TYPES.ASK_CLARIFICATION;
  if (query.behaviorType === 'correction_request' || query.isCorrection) return ACTION_TYPES.HANDLE_CORRECTION;
  if (query.behaviorType === 'exploratory_comparison' || query.isComparison) return ACTION_TYPES.COMPARE_OPTIONS;
  if (query.isComboRequest) return ACTION_TYPES.RECOMMEND_COMBO;
  if (query.requestedDrinks?.length && !query.requestedFoods?.length) return ACTION_TYPES.RECOMMEND_DRINK;
  if (query.requestedFoods?.length || query.requestedDishTerms?.length || query.budget != null || query.wantsNearby) return ACTION_TYPES.RECOMMEND_FOOD;
  return ACTION_TYPES.FALLBACK_RESPONSE;
};

export const createPlan = ({ messages = [] } = {}) => {
  const latestUserMessage = getLatestUserMessage(messages);
  const datasetCountIntent = detectDatasetCountIntent(latestUserMessage);
  const query = parseConversationQuery({ latestMessage: latestUserMessage, messages });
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
    shouldClarify: query.shouldClarify,
    query,
    datasetCountIntent,
    reasoningSummary: `Selected ${actionType} from the user's latest request and recent conversation context.`,
  };
};
