import { getStructuredChatReply } from '../../forkcast-ai.service.js';

export async function execute(input = {}) {
  const startedAt = Date.now();
  const response = await getStructuredChatReply({
    messages: input.messages,
    dataset: input.dataset,
    debug: input.debug,
    returnEvalArtifacts: true,
    providerOverride: input.providerOverride,
    userLocation: input.userLocation,
    preferenceProfile: input.preferenceProfile,
    now: input.now,
    timezone: input.timezone,
  });
  const evalArtifacts = response.eval || null;
  delete response.eval;

  return {
    input: { actionType: input.plan?.actionType },
    output: { response, evalArtifacts },
    success: true,
    latencyMs: Date.now() - startedAt,
    error: null,
  };
}
