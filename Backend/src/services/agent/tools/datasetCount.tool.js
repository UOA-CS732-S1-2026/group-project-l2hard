import { buildDatasetCountReply } from '../../dataset.service.js';

export async function execute(input = {}) {
  const startedAt = Date.now();
  const reply = buildDatasetCountReply(input.dataset, input.datasetCountIntent);
  return {
    input,
    output: {
      response: {
        reply_text: reply,
        recommendations: [],
        follow_up_question: null,
      },
      evalArtifacts: {
        query: input.plan?.query,
        topMenuCandidates: [],
        comboCandidate: null,
        providerUsed: false,
      },
    },
    success: true,
    latencyMs: Date.now() - startedAt,
    error: null,
  };
}
