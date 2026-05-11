import { TOOL_TYPES } from '../tools/toolTypes.js';
import { getTool } from '../tools/toolRegistry.js';
import { getActionHandler } from '../actions/actionRegistry.js';
import { createPlan } from '../planning/planner.service.js';
import { validatePlan } from '../planning/planValidator.js';
import { createAgentTrace } from '../trace/agentTrace.service.js';
import { runResponseGroundingGuard } from '../evaluation/responseGroundingGuard.service.js';
import { saveAgentConversationTurn } from '../memory/conversationMemory.service.js';
import { savePreferenceMemory } from '../memory/preferenceMemory.service.js';
import { polishAgentResponse } from '../responseWording.service.js';

const latestUserText = (messages = []) => [...messages].reverse().find((message) => message.role === 'user')?.content || '';

const isObjectIdLike = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));

const schedulePreferenceMemorySave = ({ userId, query }) => {
  if (!userId) return;

  savePreferenceMemory({ userId, query }).catch((error) => {
    console.warn('Agent background preference memory save failed:', error?.message || error);
  });
};

const buildAiMeta = ({ plan, trace, providerUsed = false, groundingResult, memoryResult, preferenceResult, response, validation }) => ({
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
  planDecisionReason: plan.decisionReason,
  activeConstraints: plan.activeConstraints || [],
  validationIssues: validation?.issues || [],
  validationWarnings: validation?.warnings || [],
  constraintTrace: trace.constraintTrace || null,
  providerUsed: providerUsed ? 'deepseek' : 'deterministic_fallback',
  groundingPassed: groundingResult?.passed ?? true,
  groundingIssues: groundingResult?.issues || [],
  latencyMs: {
    total: trace.totalMs,
  },
  recommendationCount: response?.recommendations?.length || 0,
});

const createToolExecutor = ({ baseContext, trace, plan }) => ({
  async execute(toolType, input = {}) {
    const tool = getTool(toolType);
    if (!tool) {
      trace.mark('tool_missing', { toolType });
      return { success: false, error: `No registered tool executor for ${toolType}`, output: null };
    }

    trace.mark('tool_start', { toolType });
    try {
      const result = await tool.execute({ ...baseContext, ...input, plan });
      trace.mark('tool_end', { toolType, success: result.success !== false, latencyMs: result.latencyMs });
      return result;
    } catch (error) {
      trace.mark('tool_error', { toolType, error: error?.message || String(error) });
      throw error;
    }
  },
});

export const runForkcastAgent = async ({ messages = [], dataset, debug = false, userLocation = null, preferenceProfile = null, userId = null, sessionId = null, providerOverride = null, now = new Date(), timezone = 'Pacific/Auckland' } = {}) => {
  const plan = createPlan({ messages, dataset });
  const validation = validatePlan(plan);
  const trace = createAgentTrace({ plan });
  trace.mark('plan_created', {
    actionType: plan.actionType,
    toolsRequired: plan.toolsRequired,
    decisionReason: plan.decisionReason,
    activeConstraints: plan.activeConstraints || [],
    validation,
  });

  if (!validation.valid) {
    const response = {
      reply_text: 'I could not plan this request clearly. Can you rephrase what you want to eat or drink?',
      recommendations: [],
      follow_up_question: 'Can you rephrase what you want to eat or drink?',
    };
    const finishedTrace = trace.finish({ validation });
    return { ...response, aiMeta: buildAiMeta({ plan, trace: finishedTrace, response, validation }) };
  }

  let response;
  let evalArtifacts = null;
  let actionMeta = null;
  const actionHandler = getActionHandler(plan.actionType);
  const baseContext = { messages, dataset, debug, userLocation, preferenceProfile, userId, sessionId, providerOverride, now, timezone };
  const runtimeContext = {
    ...baseContext,
    tools: createToolExecutor({ baseContext, trace, plan }),
    trace,
  };

  trace.mark('action_dispatch_start', { actionType: plan.actionType });
  const actionResult = await actionHandler(runtimeContext, plan);
  response = actionResult?.response || null;
  evalArtifacts = actionResult?.evalArtifacts || null;
  actionMeta = actionResult?.actionMeta || null;
  trace.mark('action_dispatch_end', {
    actionType: plan.actionType,
    recommendationCount: response?.recommendations?.length || 0,
    actionMeta,
  });

  const alreadyGeneratedByProvider = evalArtifacts?.providerUsed === true;
  let wordingProviderUsed = false;
  if (!alreadyGeneratedByProvider && response?.reply_text) {
    trace.mark('response_wording_start', { actionType: plan.actionType });
    const wordingResult = await polishAgentResponse({
      messages,
      response,
      evalArtifacts,
      actionMeta,
      plan,
      providerOverride,
    });
    response = wordingResult.response || response;
    wordingProviderUsed = wordingResult.providerUsed === true;
    if (evalArtifacts || wordingProviderUsed) {
      evalArtifacts = {
        ...(evalArtifacts || {}),
        providerUsed: alreadyGeneratedByProvider || wordingProviderUsed,
        wordingProviderUsed,
        rawWordingOutput: wordingResult.rawLlmOutput || null,
      };
    }
    trace.mark('response_wording_end', { providerUsed: wordingProviderUsed });
  }

  const groundingResult = runResponseGroundingGuard({
    response,
    candidates: evalArtifacts?.topMenuCandidates || [],
    comboCandidate: evalArtifacts?.comboCandidate || null,
  });
  response = groundingResult.correctedResponse || response;
  trace.mark('grounding_guard_checked', { passed: groundingResult.passed, corrected: groundingResult.corrected });

  const agentMeta = {
    actionType: plan.actionType,
    toolsUsed: plan.toolsRequired,
    planSummary: plan.reasoningSummary,
    actionMeta,
    retrievalCandidateIds: (evalArtifacts?.topMenuCandidates || []).map((item) => String(item.id)),
    providerUsed: (evalArtifacts?.providerUsed || wordingProviderUsed) ? 'deepseek' : 'deterministic_fallback',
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
    providerUsed: evalArtifacts?.providerUsed || wordingProviderUsed || false,
    actionType: plan.actionType,
    toolsUsed: plan.toolsRequired,
    validation,
    constraintTrace: {
      active: plan.activeConstraints || [],
      activeConstraintMode: evalArtifacts?.activeConstraintMode || null,
      retrievalNotes: evalArtifacts?.retrievalNotes || [],
      relaxed: (evalArtifacts?.retrievalNotes || []).filter((note) => String(note).includes('constraint_mode:') && !String(note).includes('strict_all_constraints')),
      replan: false,
    },
  });

  response.conversationId = memoryResult?.conversationId || (isObjectIdLike(sessionId) ? String(sessionId) : null);
  response.aiMeta = buildAiMeta({
    plan,
    trace: finishedTrace,
    providerUsed: evalArtifacts?.providerUsed || wordingProviderUsed || false,
    groundingResult,
    memoryResult,
    preferenceResult,
    response,
    validation,
  });

  if (debug) {
    response.agentTrace = finishedTrace;
    response.evalArtifacts = evalArtifacts;
  }

  return response;
};

export { TOOL_TYPES };
