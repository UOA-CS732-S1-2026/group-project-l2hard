import { apiUrl } from './apiBase.js';
const defaultHeaders = {
  'Content-Type': 'application/json',
};

const buildAuthHeaders = () => {
  const token = localStorage.getItem('token');

  if (!token) return defaultHeaders;

  return {
    ...defaultHeaders,
    Authorization: `Bearer ${token}`,
  };
};

const getErrorMessage = (data, fallback = 'Request failed') =>
  data?.msg || data?.error || data?.message || fallback;

const safeParseJson = (text) => {
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch (error) {
    return {
      parseError: error.message,
      rawBody: text,
    };
  }
};

const getLatestUserMessagePreview = (messages = []) => {
  const latestUserMessage = [...messages]
    .reverse()
    .find((message) => message?.role === 'user');

  const content = latestUserMessage?.content;
  if (typeof content !== 'string') return '';

  return content.length > 160 ? `${content.slice(0, 160)}...` : content;
};

const buildChatRequestDiagnostics = ({ messages = [], userLocation = null, sessionId = null, conversationId = null } = {}) => ({
  endpoint: '/api/ai/chat',
  sessionId,
  conversationId,
  messageCount: Array.isArray(messages) ? messages.length : 0,
  hasLocation: Boolean(userLocation),
  latestUserMessagePreview: getLatestUserMessagePreview(messages),
});

const getClientTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

const logApiFailure = (label, details) => {
  console.error(label, {
    endpoint: details.endpoint,
    status: details.status,
    statusText: details.statusText,
    errorMessage: details.errorMessage,
    requestPayload: details.requestPayload,
    responseBody: details.responseBody,
  });
};

class ChatApiError extends Error {
  constructor(message, diagnostics = {}) {
    super(message);
    this.name = 'ChatApiError';
    this.diagnostics = diagnostics;
  }
}

const parseJsonResponse = async (response, requestDiagnostics = {}) => {
  const text = await response.text();
  const data = safeParseJson(text);

  if (!response.ok) {
    const errorMessage = getErrorMessage(data, 'Request failed');
    throw new ChatApiError(errorMessage, {
      endpoint: requestDiagnostics.endpoint,
      status: response.status,
      statusText: response.statusText,
      errorMessage,
      requestPayload: requestDiagnostics,
      responseBody: data,
    });
  }

  if (data?.parseError) {
    const errorMessage = 'Invalid JSON response from server';
    throw new ChatApiError(errorMessage, {
      endpoint: requestDiagnostics.endpoint,
      status: response.status,
      statusText: response.statusText,
      errorMessage,
      requestPayload: requestDiagnostics,
      responseBody: data,
    });
  }

  return data;
};

export const requestChatResponse = async (
  messages,
  { userLocation = null, sessionId = null, conversationId = null } = {}
) => {
  const requestDiagnostics = buildChatRequestDiagnostics({
    messages,
    userLocation,
    sessionId,
    conversationId,
  });

  try {
    const response = await fetch(apiUrl('/api/ai/chat'), {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        messages,
        userLocation,
        sessionId,
        conversationId,
        requestedAt: new Date().toISOString(),
        clientTimezone: getClientTimezone(),
      }),
    });

    return parseJsonResponse(response, requestDiagnostics);
  } catch (error) {
    if (error instanceof ChatApiError) {
      logApiFailure('[Forkcast AI] Chat API request failed', error.diagnostics);
      throw error;
    }

    const diagnostics = {
      endpoint: '/api/ai/chat',
      status: null,
      statusText: null,
      errorMessage: error?.message || 'Network request failed',
      requestPayload: requestDiagnostics,
      responseBody: null,
    };

    logApiFailure('[Forkcast AI] Chat API network error', diagnostics);
    throw new ChatApiError(diagnostics.errorMessage, diagnostics);
  }
};

export const requestConversationTitle = async (messages) => {
  const requestDiagnostics = {
    endpoint: '/api/ai/title',
    messageCount: Array.isArray(messages) ? messages.length : 0,
    latestUserMessagePreview: getLatestUserMessagePreview(messages),
  };

  try {
    const response = await fetch(apiUrl('/api/ai/title'), {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ messages }),
    });

    return parseJsonResponse(response, requestDiagnostics);
  } catch (error) {
    if (error instanceof ChatApiError) {
      logApiFailure('[Forkcast AI] Title API request failed', error.diagnostics);
      throw error;
    }

    const diagnostics = {
      endpoint: '/api/ai/title',
      status: null,
      statusText: null,
      errorMessage: error?.message || 'Network request failed',
      requestPayload: requestDiagnostics,
      responseBody: null,
    };

    logApiFailure('[Forkcast AI] Title API network error', diagnostics);
    throw new ChatApiError(diagnostics.errorMessage, diagnostics);
  }
};
