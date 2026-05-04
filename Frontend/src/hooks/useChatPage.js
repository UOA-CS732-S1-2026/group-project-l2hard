import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHAT_ERROR_MESSAGE,
  CHAT_STORAGE_KEY,
  DEFAULT_CHAT_TITLE,
  DEFAULT_WELCOME_MESSAGE,
} from '../constants/chat.js';
import { parseStoredTimestamp } from '../utils/date.js';
import {
  requestChatResponse,
  requestConversationTitle,
} from '../services/chatApi.js';
import {
  deleteConversation,
  getConversationMessages,
  getConversations,
} from '../services/conversationApi.js';
import { getBrowserLocation, isValidLocation } from '../utils/location.js';
import { isLoggedIn } from '../utils/auth.js';

const CONVERSATIONS_UPDATED_EVENT = 'forkcast:conversations-updated';

const createId = () => crypto.randomUUID();

const normalizeDistanceMinutes = (value, fallback = 10) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallback;
  return numeric > 60 ? Math.round(numeric / 100) : numeric;
};

const normalizeDistanceLabel = (label, value) => {
  if (label && /\bmin\b/i.test(String(label))) return String(label);
  return `Within ${normalizeDistanceMinutes(value)} min`;
};

const normalizeMessage = (message) => ({
  id: message.id ?? message._id ?? createId(),
  role: message.role ?? (message.senderType === 'assistant' || message.type === 'ai' ? 'model' : 'user'),
  content:
    typeof message.content === 'string'
      ? message.content
      : message.replyText ?? message.text ?? '',
  timestamp:
    message.timestamp ??
    (message.createdAt ? new Date(message.createdAt).getTime() : parseStoredTimestamp(message.time)),
  image: message.image,
  recommendation: message.recommendation,
  structuredContent: message.structuredContent ?? null,
  aiMeta: message.aiMeta ?? message.agentMeta ?? message.structuredContent?.aiMeta ?? null,
});

const normalizeSession = (session) => ({
  id: session.id ?? createId(),
  title: session.title ?? DEFAULT_CHAT_TITLE,
  sourceKey: session.sourceKey ?? null,
  backendConversationId: session.backendConversationId ?? session.conversationId ?? null,
  updatedAt: session.updatedAt ?? Date.now(),
  preview: session.preview ?? session.lastMessage ?? '',
  source: session.source ?? 'local',
  messages: Array.isArray(session.messages) ? session.messages.map(normalizeMessage) : [],
});

const isEmptyDraftSession = (session) =>
  Boolean(session) &&
  (session.title ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
  !session.sourceKey &&
  !session.backendConversationId &&
  (!Array.isArray(session.messages) || session.messages.length === 0);

const isUnsyncedMongoSession = (session) =>
  Boolean(session) &&
  session.source === 'mongo' &&
  !session.backendConversationId;

const loadLocalSessions = () => {
  const savedSessions = localStorage.getItem(CHAT_STORAGE_KEY);
  if (!savedSessions) return [];

  try {
    const parsedSessions = JSON.parse(savedSessions);
    if (!Array.isArray(parsedSessions) || parsedSessions.length === 0) return [];

    return parsedSessions
      .map((session) => normalizeSession({ ...session, source: 'local' }))
      .filter((session) => !isEmptyDraftSession(session));
  } catch (error) {
    console.error('Failed to parse chat sessions', error);
    return [];
  }
};

const buildSearchPrompt = (searchContext) => {
  if (searchContext?.prompt && String(searchContext.prompt).trim()) {
    return String(searchContext.prompt).trim();
  }

  const budget = Number(searchContext?.budget) || 15;
  const cuisineLabel =
    searchContext?.cuisineLabel || searchContext?.category || searchContext?.cuisine || 'food';
  const distanceLabel =
    searchContext?.distance || searchContext?.distanceLabel
      ? normalizeDistanceLabel(searchContext?.distanceLabel, searchContext?.distance)
      : 'Within 10 min';

  return `I have $${budget} and want ${cuisineLabel}. Please recommend something within ${String(
    distanceLabel
  ).toLowerCase()}.`;
};

const buildSearchTitle = (searchContext) => {
  const cuisineLabel =
    searchContext?.cuisineLabel || searchContext?.category || searchContext?.cuisine || 'food';
  const budget = Number(searchContext?.budget) || 15;
  return `${cuisineLabel} under $${budget}`;
};

const createSearchSession = (searchContext, sourceKey, loggedIn) =>
  normalizeSession({
    id: createId(),
    title: buildSearchTitle(searchContext),
    sourceKey,
    updatedAt: Date.now(),
    source: loggedIn ? 'mongo' : 'local',
    messages: [
      {
        id: createId(),
        role: 'user',
        content: buildSearchPrompt(searchContext),
        timestamp: Date.now(),
      },
    ],
  });

const createDraftSession = (overrides = {}) =>
  normalizeSession({
    id: overrides.id ?? createId(),
    title: DEFAULT_CHAT_TITLE,
    sourceKey: null,
    updatedAt: Date.now(),
    messages: [],
    source: overrides.source ?? (isLoggedIn() ? 'mongo' : 'local'),
    ...overrides,
  });

const stripLocalOnlyMessageData = (messages = []) =>
  messages.map(({ image, recommendation, structuredContent, aiMeta, ...message }) => message);

const getConversationTitle = (conversation) =>
  conversation?.title || conversation?.summary || 'Forkcast chat';

const mapConversationToSession = (conversation, previousSessions = []) => {
  const id = String(conversation.id || conversation._id);
  const previous = previousSessions.find(
    (session) => session.id === id || session.backendConversationId === id
  );

  return normalizeSession({
    id,
    backendConversationId: id,
    title: getConversationTitle(conversation),
    preview: conversation.lastMessage || previous?.preview || '',
    updatedAt: conversation.updatedAt
      ? new Date(conversation.updatedAt).getTime()
      : previous?.updatedAt || Date.now(),
    source: 'mongo',
    messages: previous?.messages || [],
  });
};

const mapStoredMessagesToUi = (messages = []) =>
  messages.map((message) =>
    normalizeMessage({
      id: message._id || message.id,
      role: message.role === 'assistant' || message.senderType === 'assistant' ? 'model' : 'user',
      content: message.content || message.text,
      timestamp: message.createdAt ? new Date(message.createdAt).getTime() : Date.now(),
      structuredContent: message.structuredContent,
      aiMeta: message.agentMeta,
    })
  );

const validateAssistantResponseShape = (data) => {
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

const logUnexpectedAssistantResponse = (issues, data, sessionId) => {
  if (issues.length === 0) return;
  console.warn('[Forkcast AI] Unexpected assistant response shape', {
    sessionId,
    issues,
    aiMeta: data?.aiMeta ?? null,
    response: data,
  });
};

const logChatFailure = (error, sessionId, messages) => {
  console.error('[Forkcast AI] Chat flow failed', {
    sessionId,
    messageCount: messages.length,
    errorMessage: error?.message || 'Unknown chat error',
    diagnostics: error?.diagnostics ?? null,
  });
};

export const useChatPage = (searchContext) => {
  const loggedIn = isLoggedIn();
  const initialSessionsRef = useRef(null);
  const appliedSearchRef = useRef(null);
  const autoRequestedSessionRef = useRef(new Set());
  const scrollRef = useRef(null);
  const emptyMessagesRef = useRef([]);

  if (!initialSessionsRef.current) {
    initialSessionsRef.current = loggedIn ? [] : loadLocalSessions();
  }

  const [inputValue, setInputValue] = useState('');
  const [sessions, setSessions] = useState(initialSessionsRef.current);
  const [activeSessionId, setActiveSessionId] = useState(
    initialSessionsRef.current[0]?.id ?? null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [pendingReply, setPendingReply] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  const activeSession = sessions.find((session) => session.id === activeSessionId) || null;
  const currentMessages = useMemo(
    () => activeSession?.messages ?? emptyMessagesRef.current,
    [activeSession]
  );

  const refreshMongoSessions = useCallback(async () => {
    if (!loggedIn) return;

    try {
      const result = await getConversations();
      const conversations = Array.isArray(result?.data) ? result.data : [];

      setSessions((previousSessions) => {
        const mappedSessions = conversations.map((conversation) =>
          mapConversationToSession(conversation, previousSessions)
        );

        const unsyncedSessions = previousSessions.filter(isUnsyncedMongoSession);
        const nextSessions = [
          ...unsyncedSessions,
          ...mappedSessions.filter(
            (session) =>
              !unsyncedSessions.some(
                (draft) =>
                  draft.id === session.id ||
                  draft.backendConversationId === session.backendConversationId
              )
          ),
        ];

        const stillActive = nextSessions.some((session) => session.id === activeSessionId);
        if (!stillActive && !activeSessionId && nextSessions[0]) {
          queueMicrotask(() => setActiveSessionId(nextSessions[0].id));
        }
        return nextSessions;
      });
    } catch (error) {
      console.error('Failed to load MongoDB conversations:', error);
    }
  }, [activeSessionId, loggedIn]);

  const restoreConversation = useCallback(async (conversationId) => {
    if (!conversationId) return;

    try {
      const response = await getConversationMessages(conversationId);
      const loadedMessages = mapStoredMessagesToUi(response.data?.messages || []);
      const restoredSession = normalizeSession({
        id: conversationId,
        backendConversationId: conversationId,
        title: getConversationTitle(response.data?.conversation),
        preview: loadedMessages.at(-1)?.content || '',
        updatedAt: Date.now(),
        source: 'mongo',
        messages: loadedMessages,
      });

      setSessions((previousSessions) => [
        restoredSession,
        ...previousSessions.filter((session) => session.id !== restoredSession.id),
      ]);
      setActiveSessionId(restoredSession.id);
    } catch (error) {
      console.error('Failed to restore conversation', error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadUserLocation = async () => {
      const result = await getBrowserLocation();
      if (!isMounted) return;
      if (isValidLocation(result.location)) setUserLocation(result.location);
    };

    loadUserLocation();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    refreshMongoSessions();

    const handleUpdate = () => refreshMongoSessions();
    window.addEventListener(CONVERSATIONS_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(CONVERSATIONS_UPDATED_EVENT, handleUpdate);
  }, [loggedIn, refreshMongoSessions]);

  useEffect(() => {
    if (loggedIn) return;
    const persistedSessions = sessions.filter((session) => !isEmptyDraftSession(session));
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(persistedSessions));
  }, [loggedIn, sessions]);

  useEffect(() => {
    const conversationId = searchContext?.conversationId;
    if (!conversationId) return;
    if (appliedSearchRef.current === `conversation:${conversationId}`) return;
    appliedSearchRef.current = `conversation:${conversationId}`;
    restoreConversation(conversationId);
  }, [restoreConversation, searchContext?.conversationId]);

  useEffect(() => {
    if (!loggedIn) return;
    const session = sessions.find((item) => item.id === activeSessionId);
    if (!session?.backendConversationId || session.messages.length > 0) return;
    restoreConversation(session.backendConversationId);
  }, [activeSessionId, loggedIn, restoreConversation, sessions]);

  const updateSessionMessages = (sessionId, nextMessages, overrides = {}) => {
    const nextId = overrides.id || sessionId;

    setSessions((previousSessions) => {
      const session =
        previousSessions.find(
          (item) => item.id === sessionId || item.id === nextId || item.backendConversationId === nextId
        ) || createDraftSession({ id: sessionId, source: loggedIn ? 'mongo' : 'local' });

      const nextSession = normalizeSession({
        ...session,
        ...overrides,
        id: nextId,
        messages: nextMessages,
        updatedAt: Date.now(),
        preview: nextMessages.at(-1)?.content || session.preview || '',
        source: loggedIn ? 'mongo' : 'local',
      });

      return [
        nextSession,
        ...previousSessions.filter(
          (item) =>
            item.id !== sessionId &&
            item.id !== nextSession.id &&
            item.backendConversationId !== nextSession.backendConversationId &&
            !isEmptyDraftSession(item)
        ),
      ];
    });
  };

  const generateTitle = async (messages, fallbackTitle) => {
    try {
      const data = await requestConversationTitle(messages);
      return data.title || fallbackTitle;
    } catch (error) {
      console.error('Title generation failed', error);
      return fallbackTitle;
    }
  };

  const runAssistantReply = async ({ sessionId, baseMessages, existingTitle = DEFAULT_CHAT_TITLE }) => {
    setIsLoading(true);
    setPendingReply({ startedAt: Date.now(), stage: 'parsing' });

    try {
      const sessionBeforeRequest =
        sessions.find((session) => session.id === sessionId) || activeSession;
      const conversationId = sessionBeforeRequest?.backendConversationId || null;
      const apiMessages = stripLocalOnlyMessageData(baseMessages);
      const data = await requestChatResponse(apiMessages, {
        userLocation,
        sessionId: conversationId || sessionId,
        conversationId,
      });

      logUnexpectedAssistantResponse(validateAssistantResponseShape(data), data, sessionId);
      setPendingReply((current) => (current ? { ...current, stage: 'generation' } : null));

      const modelContent = data.reply_text || data.follow_up_question || '';
      const nextMessages = [
        ...baseMessages,
        {
          id: createId(),
          role: 'model',
          content: modelContent,
          structuredContent: data,
          aiMeta: data?.aiMeta ?? null,
          timestamp: Date.now(),
        },
      ];
      const backendConversationId = data?.conversationId || conversationId || null;
      const nextSessionId = loggedIn && backendConversationId ? backendConversationId : sessionId;

      setPendingReply(null);
      updateSessionMessages(sessionId, nextMessages, {
        id: nextSessionId,
        backendConversationId,
      });
      setActiveSessionId(nextSessionId);

      const sessionNeedsGeneratedTitle =
        (existingTitle ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
        baseMessages.filter((message) => message.role === 'user').length === 1;

      if (sessionNeedsGeneratedTitle && modelContent.trim()) {
        const newTitle = await generateTitle(stripLocalOnlyMessageData(baseMessages), DEFAULT_CHAT_TITLE);
        updateSessionMessages(nextSessionId, nextMessages, {
          title: newTitle,
          backendConversationId,
        });
      }

      if (loggedIn) {
        window.dispatchEvent(new Event(CONVERSATIONS_UPDATED_EVENT));
      }
    } catch (error) {
      logChatFailure(error, sessionId, baseMessages);
      setPendingReply(null);
      updateSessionMessages(sessionId, [
        ...baseMessages,
        {
          id: createId(),
          role: 'model',
          content: CHAT_ERROR_MESSAGE,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setPendingReply(null);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!searchContext || searchContext?.conversationId) return;

    const sourceKey = JSON.stringify(searchContext);
    if (appliedSearchRef.current === sourceKey) return;
    appliedSearchRef.current = sourceKey;

    let targetSessionId = null;
    let targetMessages = null;
    let targetTitle = DEFAULT_CHAT_TITLE;

    setSessions((previousSessions) => {
      const existingSession = previousSessions.find((session) => session.sourceKey === sourceKey);

      if (existingSession) {
        targetSessionId = existingSession.id;
        targetMessages = existingSession.messages;
        targetTitle = existingSession.title;
        setActiveSessionId(existingSession.id);
        return previousSessions;
      }

      const searchSession = createSearchSession(searchContext, sourceKey, loggedIn);
      targetSessionId = searchSession.id;
      targetMessages = searchSession.messages;
      targetTitle = searchSession.title;
      setActiveSessionId(searchSession.id);

      return [searchSession, ...previousSessions.filter((session) => session.id !== searchSession.id)];
    });

    queueMicrotask(() => {
      if (!targetSessionId || !targetMessages) return;
      if (autoRequestedSessionRef.current.has(targetSessionId)) return;
      autoRequestedSessionRef.current.add(targetSessionId);

      const hasModelReply = targetMessages.some((message) => message.role === 'model');
      if (hasModelReply) return;

      runAssistantReply({
        sessionId: targetSessionId,
        baseMessages: targetMessages,
        existingTitle: targetTitle,
      });
    });
  }, [searchContext, userLocation]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [currentMessages, pendingReply]);

  const handleSendMessage = async () => {
    const trimmedInput = inputValue.trim();
    if (!trimmedInput || isLoading) return;

    const userMessage = {
      id: createId(),
      role: 'user',
      content: trimmedInput,
      timestamp: Date.now(),
    };

    const baseSession = activeSession || createDraftSession({ source: loggedIn ? 'mongo' : 'local' });
    const targetSessionId = activeSession?.id ?? baseSession.id;
    const nextMessages = [...(baseSession.messages ?? []), userMessage];

    setInputValue('');
    setActiveSessionId(targetSessionId);
    updateSessionMessages(targetSessionId, nextMessages, {
      title: baseSession.title ?? DEFAULT_CHAT_TITLE,
      backendConversationId: baseSession.backendConversationId || null,
    });

    await runAssistantReply({
      sessionId: targetSessionId,
      baseMessages: nextMessages,
      existingTitle: baseSession.title ?? DEFAULT_CHAT_TITLE,
    });
  };

  const handleNewChat = () => {
    const draftSession = createDraftSession({
      source: loggedIn ? 'mongo' : 'local',
    });

    setSessions((previousSessions) => [
      draftSession,
      ...previousSessions.filter((session) => !isEmptyDraftSession(session)),
    ]);
    setActiveSessionId(draftSession.id);
    setInputValue('');
    setPendingReply(null);
    setIsLoading(false);
  };

  const handleDeleteSession = async (sessionId) => {
    const target = sessions.find((session) => session.id === sessionId);

    if (loggedIn && target?.backendConversationId) {
      try {
        await deleteConversation(target.backendConversationId);
        window.dispatchEvent(new Event(CONVERSATIONS_UPDATED_EVENT));
      } catch (error) {
        console.error('Failed to delete conversation:', error);
      }
    }

    setSessions((previousSessions) => {
      const nextSessions = previousSessions.filter((session) => session.id !== sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(nextSessions[0]?.id ?? null);
        setInputValue('');
        setPendingReply(null);
        setIsLoading(false);
      }
      return nextSessions;
    });
  };

  const handleClearSessions = async () => {
    if (loggedIn) {
      const mongoIds = sessions.map((session) => session.backendConversationId).filter(Boolean);
      await Promise.allSettled(mongoIds.map((id) => deleteConversation(id)));
      window.dispatchEvent(new Event(CONVERSATIONS_UPDATED_EVENT));
    } else {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    }

    setSessions([]);
    setActiveSessionId(null);
    setInputValue('');
    setPendingReply(null);
    setIsLoading(false);
  };

  const pendingReplyLabel = pendingReply
    ? pendingReply.stage === 'parsing'
      ? 'Getting your request ready...'
      : pendingReply.stage === 'retrieval'
        ? 'Checking the best food and drink matches...'
        : pendingReply.stage === 'generation'
          ? 'Putting together a friendly answer...'
          : 'Thinking...'
    : '';

  const handleApplySuggestion = (suggestion) => {
    setInputValue(suggestion);
  };

  return {
    activeSessionId,
    currentMessages,
    defaultWelcomeMessage: DEFAULT_WELCOME_MESSAGE,
    handleApplySuggestion,
    handleSendMessage,
    inputValue,
    isLoading,
    pendingReply,
    pendingReplyLabel,
    pendingReplyTimestamp: pendingReply?.startedAt ?? null,
    scrollRef,
    sessions,
    handleClearSessions,
    handleDeleteSession,
    handleNewChat,
    setActiveSessionId,
    setInputValue,
  };
};
