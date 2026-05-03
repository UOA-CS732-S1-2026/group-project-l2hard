import { useEffect, useMemo, useRef, useState } from 'react';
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
import { getBrowserLocation, isValidLocation } from '../utils/location.js';
import { getConversationMessages } from '../services/conversationApi.js';

const createId = () => crypto.randomUUID();

const normalizeMessage = (message) => ({
  id: message.id ?? createId(),
  role: message.role ?? (message.type === 'ai' ? 'model' : 'user'),
  content:
    typeof message.content === 'string'
      ? message.content
      : message.replyText ?? message.text ?? '',
  timestamp: message.timestamp ?? parseStoredTimestamp(message.time),
  image: message.image,
  recommendation: message.recommendation,
  structuredContent: message.structuredContent ?? null,
  aiMeta: message.aiMeta ?? message.structuredContent?.aiMeta ?? null,
});

const normalizeSession = (session) => ({
  id: session.id ?? createId(),
  title: session.title ?? DEFAULT_CHAT_TITLE,
  sourceKey: session.sourceKey ?? null,
  backendConversationId: session.backendConversationId ?? session.conversationId ?? null,
  updatedAt: session.updatedAt ?? Date.now(),
  messages: Array.isArray(session.messages)
    ? session.messages.map(normalizeMessage)
    : [],
});

const isEmptyDraftSession = (session) =>
  Boolean(session) &&
  (session.title ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
  !session.sourceKey &&
  (!Array.isArray(session.messages) || session.messages.length === 0);

const createDefaultSessions = () => [];

const buildSearchPrompt = (searchContext) => {
  if (searchContext?.prompt && String(searchContext.prompt).trim()) {
    return String(searchContext.prompt).trim();
  }

  const budget = Number(searchContext?.budget) || 15;
  const cuisineLabel =
    searchContext?.cuisineLabel ||
    searchContext?.category ||
    searchContext?.cuisine ||
    'food';
  const distanceLabel =
    searchContext?.distanceLabel ||
    (searchContext?.distance ? `Within ${searchContext.distance} min` : 'Within 10 min');

  return `I have $${budget} and want ${cuisineLabel}. Please recommend something within ${String(
    distanceLabel
  ).toLowerCase()}.`;
};

const buildSearchTitle = (searchContext) => {
  const cuisineLabel =
    searchContext?.cuisineLabel ||
    searchContext?.category ||
    searchContext?.cuisine ||
    'food';
  const budget = Number(searchContext?.budget) || 15;

  return `${cuisineLabel} under $${budget}`;
};

const createSearchSession = (searchContext, sourceKey) => {
  const prompt = buildSearchPrompt(searchContext);

  return normalizeSession({
    id: createId(),
    title: buildSearchTitle(searchContext),
    sourceKey,
    updatedAt: Date.now(),
    messages: [
      {
        id: createId(),
        role: 'user',
        content: prompt,
        timestamp: Date.now(),
      },
    ],
  });
};

const createDraftSession = (overrides = {}) => ({
  id: overrides.id ?? createId(),
  title: DEFAULT_CHAT_TITLE,
  sourceKey: null,
  updatedAt: Date.now(),
  messages: [],
  ...overrides,
});

const loadInitialSessions = () => {
  const savedSessions = localStorage.getItem(CHAT_STORAGE_KEY);

  if (!savedSessions) {
    return createDefaultSessions();
  }

  try {
    const parsedSessions = JSON.parse(savedSessions);

    if (!Array.isArray(parsedSessions) || parsedSessions.length === 0) {
      return createDefaultSessions();
    }

    const normalizedSessions = parsedSessions.map(normalizeSession);
    const persistedSessions = normalizedSessions.filter(
      (session) => !isEmptyDraftSession(session)
    );

    return persistedSessions.length > 0
      ? persistedSessions
      : createDefaultSessions();
  } catch (error) {
    console.error('Failed to parse chat sessions', error);
    return createDefaultSessions();
  }
};

const buildUpdatedSession = (session, messages, overrides = {}) => ({
  ...session,
  ...overrides,
  messages,
  updatedAt: Date.now(),
});

const stripLocalOnlyMessageData = (messages = []) =>
  messages.map(({ image, recommendation, structuredContent, aiMeta, ...message }) => message);

const validateAssistantResponseShape = (data) => {
  const issues = [];

  if (!data || typeof data !== 'object') {
    return ['Response is not an object'];
  }

  if (
    typeof data.reply_text !== 'string' &&
    typeof data.follow_up_question !== 'string'
  ) {
    issues.push('Missing reply_text or follow_up_question');
  }

  if (data.recommendations !== undefined && !Array.isArray(data.recommendations)) {
    issues.push('recommendations is not an array');
  }

  if (
    data.aiMeta !== undefined &&
    (data.aiMeta === null || typeof data.aiMeta !== 'object')
  ) {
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
  const initialSessionsRef = useRef(null);
  const appliedSearchRef = useRef(null);
  const autoRequestedSessionRef = useRef(new Set());
  const scrollRef = useRef(null);
  const emptyMessagesRef = useRef([]);

  if (!initialSessionsRef.current) {
    initialSessionsRef.current = loadInitialSessions();
  }

  const [inputValue, setInputValue] = useState('');
  const [sessions, setSessions] = useState(initialSessionsRef.current);
  const [activeSessionId, setActiveSessionId] = useState(
    initialSessionsRef.current[0]?.id ?? null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [pendingReply, setPendingReply] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  const activeSession =
    sessions.find((session) => session.id === activeSessionId) || null;

  const currentMessages = useMemo(
    () => activeSession?.messages ?? emptyMessagesRef.current,
    [activeSession]
  );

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
    const conversationId = searchContext?.conversationId;
    if (!conversationId) return;
    if (appliedSearchRef.current === `conversation:${conversationId}`) return;
    appliedSearchRef.current = `conversation:${conversationId}`;

    let isMounted = true;

    getConversationMessages(conversationId)
      .then((response) => {
        if (!isMounted) return;
        const loadedMessages = (response.data?.messages || []).map((message) =>
          normalizeMessage({
            id: message._id,
            role: message.role === 'assistant' ? 'model' : 'user',
            content: message.content || message.text,
            timestamp: message.createdAt ? new Date(message.createdAt).getTime() : Date.now(),
            structuredContent: message.structuredContent,
            aiMeta: message.agentMeta,
          })
        );
        const restoredSession = normalizeSession({
          id: conversationId,
          backendConversationId: conversationId,
          title: response.data?.conversation?.summary || 'Forkcast chat',
          updatedAt: Date.now(),
          messages: loadedMessages,
        });
        setSessions((previousSessions) => [
          restoredSession,
          ...previousSessions.filter((session) => session.id !== restoredSession.id),
        ]);
        setActiveSessionId(restoredSession.id);
      })
      .catch((error) => console.error('Failed to restore conversation', error));

    return () => {
      isMounted = false;
    };
  }, [searchContext?.conversationId]);

  useEffect(() => {
    const persistedSessions = sessions.filter(
      (session) => !isEmptyDraftSession(session)
    );
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(persistedSessions));
  }, [sessions]);

  const updateSessionMessages = (sessionId, nextMessages, overrides = {}) => {
    setSessions((previousSessions) => {
      const session =
        previousSessions.find((item) => item.id === sessionId) ||
        createDraftSession({ id: sessionId });

      const nextSession = buildUpdatedSession(session, nextMessages, overrides);

      return [
        nextSession,
        ...previousSessions.filter(
          (item) => item.id !== nextSession.id && !isEmptyDraftSession(item)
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

  const runAssistantReply = async ({
    sessionId,
    baseMessages,
    existingTitle = DEFAULT_CHAT_TITLE,
  }) => {
    setIsLoading(true);
    setPendingReply({
      startedAt: Date.now(),
      stage: 'parsing',
    });

    try {
      const apiMessages = stripLocalOnlyMessageData(baseMessages);
      const data = await requestChatResponse(apiMessages, {
        userLocation,
        sessionId: activeSession?.backendConversationId || sessionId,
      });

      logUnexpectedAssistantResponse(
        validateAssistantResponseShape(data),
        data,
        sessionId
      );

      setPendingReply((current) =>
        current ? { ...current, stage: 'generation' } : null
      );

      const modelMessageId = createId();
      const modelContent = data.reply_text || data.follow_up_question || '';

      const nextMessages = [
        ...baseMessages,
        {
          id: modelMessageId,
          role: 'model',
          content: modelContent,
          structuredContent: data,
          aiMeta: data?.aiMeta ?? null,
          timestamp: Date.now(),
        },
      ];

      setPendingReply(null);
      updateSessionMessages(sessionId, nextMessages, { backendConversationId: data?.conversationId || activeSession?.backendConversationId || null });

      const sessionNeedsGeneratedTitle =
        (existingTitle ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
        baseMessages.filter((message) => message.role === 'user').length === 1;

      if (sessionNeedsGeneratedTitle && modelContent.trim()) {
        const newTitle = await generateTitle(
          stripLocalOnlyMessageData(baseMessages),
          DEFAULT_CHAT_TITLE
        );

        updateSessionMessages(sessionId, nextMessages, { title: newTitle, backendConversationId: data?.conversationId || activeSession?.backendConversationId || null });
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
    if (!searchContext) return;

    const sourceKey = JSON.stringify(searchContext);
    if (appliedSearchRef.current === sourceKey) return;
    appliedSearchRef.current = sourceKey;

    let targetSessionId = null;
    let targetMessages = null;
    let targetTitle = DEFAULT_CHAT_TITLE;

    setSessions((previousSessions) => {
      const existingSession = previousSessions.find(
        (session) => session.sourceKey === sourceKey
      );

      if (existingSession) {
        targetSessionId = existingSession.id;
        targetMessages = existingSession.messages;
        targetTitle = existingSession.title;
        setActiveSessionId(existingSession.id);
        return previousSessions;
      }

      const searchSession = createSearchSession(searchContext, sourceKey);
      targetSessionId = searchSession.id;
      targetMessages = searchSession.messages;
      targetTitle = searchSession.title;
      setActiveSessionId(searchSession.id);

      return [
        searchSession,
        ...previousSessions.filter((session) => session.id !== searchSession.id),
      ];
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

    const baseSession = activeSession || createDraftSession();
    const targetSessionId = activeSession?.id ?? baseSession.id;
    const nextMessages = [...(baseSession.messages ?? []), userMessage];

    setInputValue('');
    setActiveSessionId(targetSessionId);

    updateSessionMessages(targetSessionId, nextMessages, {
      title: baseSession.title ?? DEFAULT_CHAT_TITLE,
    });

    await runAssistantReply({
      sessionId: targetSessionId,
      baseMessages: nextMessages,
      existingTitle: baseSession.title ?? DEFAULT_CHAT_TITLE,
    });
  };

  const handleNewChat = () => {
    setSessions((previousSessions) =>
      previousSessions.filter((session) => !isEmptyDraftSession(session))
    );
    setActiveSessionId(null);
    setInputValue('');
    setPendingReply(null);
    setIsLoading(false);
  };

  const handleDeleteSession = (sessionId) => {
    setSessions((previousSessions) => {
      const nextSessions = previousSessions.filter(
        (session) => session.id !== sessionId
      );

      if (activeSessionId === sessionId) {
        setActiveSessionId(nextSessions[0]?.id ?? null);
        setInputValue('');
        setPendingReply(null);
        setIsLoading(false);
      }

      return nextSessions;
    });
  };

  const handleClearSessions = () => {
    setSessions([]);
    setActiveSessionId(null);
    setInputValue('');
    setPendingReply(null);
    setIsLoading(false);
    localStorage.removeItem(CHAT_STORAGE_KEY);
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

  const pendingReplyTimestamp = pendingReply?.startedAt ?? null;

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
    pendingReplyTimestamp,
    scrollRef,
    sessions,
    handleClearSessions,
    handleDeleteSession,
    handleNewChat,
    setActiveSessionId,
    setInputValue,
  };
};