import { TOOL_TYPES } from '../tools/toolTypes.js';

export const executeStructuredRecommendation = async (context = {}, plan = {}) => {
  const result = await context.tools.execute(TOOL_TYPES.LLM_GENERATOR, { plan });
  return {
    ...(result.output || {}),
    actionMeta: {
      actionType: plan.actionType,
      dispatchedByRegistry: true,
      toolsInvoked: [TOOL_TYPES.LLM_GENERATOR],
    },
  };
};
