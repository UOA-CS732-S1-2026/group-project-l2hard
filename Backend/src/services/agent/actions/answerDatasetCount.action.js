import { TOOL_TYPES } from '../tools/toolTypes.js';

export async function execute(context = {}, plan = {}) {
  const result = await context.tools.execute(TOOL_TYPES.DATASET_COUNT, {
    plan,
    datasetCountIntent: plan.datasetCountIntent,
  });

  return {
    ...(result.output || {}),
    actionMeta: {
      actionType: plan.actionType,
      dispatchedByRegistry: true,
      toolsInvoked: [TOOL_TYPES.DATASET_COUNT],
    },
  };
}
