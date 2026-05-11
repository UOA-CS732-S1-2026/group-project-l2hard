/**
 * File responsibility: Validate and log AI chat response contracts.
 */
export const validateAssistantResponseShape = (data) => {
  const issues = [];

  if (!data || typeof data !== 'object') return ['Response is not an object'];
  if (typeof data.reply_text !== 'string' && typeof data.follow_up_question !== 'string') {
    issues.push('Missing reply_text or follow_up_question');
  }
  if (data.recommendations !== undefined && !Array.isArray(data.recommendations)) {
    issues.push('recommendations is not an array');
  }
  if (data.aiMeta !== undefined && (data.aiMeta === null || typeof data.aiMeta !== 'object')) {
    issues.push('aiMeta is not an object');
  }

  return issues;
};

export const logUnexpectedAssistantResponse = (issues, data, sessionId) => {
  if (issues.length === 0) return;
  console.warn('[Forkcast AI] Unexpected assistant response shape', {
    sessionId,
    issues,
    aiMeta: data?.aiMeta ?? null,
    response: data,
  });
};

export const logChatFailure = (error, sessionId, messages = []) => {
  console.error('[Forkcast AI] Chat flow failed', {
    sessionId,
    messageCount: messages.length,
    errorMessage: error?.message || 'Unknown chat error',
    diagnostics: error?.diagnostics ?? null,
  });
};
