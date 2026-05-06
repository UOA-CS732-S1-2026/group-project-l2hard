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

const scheduleMemorySave = ({ userId, sessionId, userMessage, assistantResponse, agentMeta, query }) => {
  if (!userId) return;

  Promise.allSettled([
    saveAgentConversationTurn({
      userId,
      sessionId,
      userMessage,
      assistantResponse,
      agentMeta,
    }),
    savePreferenceMemory({ userId, query }),
  ]).then((results) => {
    results.forEach((result) => {
      if (result.status === 'rejected') {
        console.warn('Agent background memory save failed:', result.reason?.message || result.reason);
      }
    });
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
  const memoryResult = { saved: Boolean(userId), pending: Boolean(userId) };
  const preferenceResult = { saved: Boolean(userId), pending: Boolean(userId) };
  trace.mark('memory_save_scheduled', { conversation: memoryResult, preference: preferenceResult });

  const finishedTrace = trace.finish({
    providerUsed: evalArtifacts?.providerUsed || false,
    actionType: plan.actionType,
    toolsUsed: plan.toolsRequired,
  });

  response.conversationId = isObjectIdLike(sessionId) ? String(sessionId) : null;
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

  scheduleMemorySave({
    userId,
    sessionId,
    userMessage: latestUserText(messages),
    assistantResponse: response,
    agentMeta,
    query: plan.query,
  });

  return response;
};

export { TOOL_TYPES };
