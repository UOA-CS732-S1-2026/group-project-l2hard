export async function execute(context = {}, plan = {}) {
  return {
    reply_text: 'This action is handled by the Forkcast agent runtime.',
    recommendations: [],
    follow_up_question: null,
    actionMeta: {
      actionType: plan.actionType,
      delegatedToRuntime: true,
    },
  };
}
