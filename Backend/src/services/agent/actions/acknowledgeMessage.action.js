export async function execute(context = {}, plan = {}) {
  return {
    response: {
      reply_text: 'You are welcome. Happy to help when you want another food or drink idea.',
      recommendations: [],
      follow_up_question: null,
    },
    evalArtifacts: {
      query: plan.query,
      topMenuCandidates: [],
      comboCandidate: null,
      providerUsed: false,
    },
    actionMeta: {
      actionType: plan.actionType,
      dispatchedByRegistry: true,
      source: 'social_acknowledgement',
      toolsInvoked: [],
    },
  };
}
