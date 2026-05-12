import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CHAT_TITLE, DEFAULT_WELCOME_MESSAGE } from '../constants/chat.js';
import { deleteConversation } from '../services/conversationApi.js';
import { isLoggedIn } from '../utils/auth.js';
import { clearLocalSessions, loadLocalSessions, persistLocalSessions } from '../features/chat/utils/chatStorage.js';
import {
  createDraftSession,
  createId,
  createSearchSession,
  isEmptyDraftSession,
  normalizeSession,
} from '../features/chat/utils/chatSessionMapper.js';
import { useAssistantReply, getPendingReplyLabel } from '../features/chat/hooks/useAssistantReply.js';
import { CONVERSATIONS_UPDATED_EVENT, useMongoConversations } from '../features/chat/hooks/useMongoConversations.js';
import { useUserLocation } from '../features/chat/hooks/useUserLocation.js';

const EMPTY_MESSAGES = [];

const loadInitialSessions = (loggedIn) => (loggedIn ? [] : loadLocalSessions());

const isRecommendationExplanationRequest = (value = '') =>
  /\bwhy\b/i.test(value) || /为什么|為什麼|爲什麼/.test(value);

const getReferencedRecommendationIndex = (value = '') => {
  const normalized = String(value || '').toLowerCase();
  if (/\b(second|2nd|number two|option 2)\b/.test(normalized) || /第二/.test(normalized)) return 1;
  if (/\b(third|3rd|number three|option 3)\b/.test(normalized) || /第三/.test(normalized)) return 2;
  if (/\b(fourth|4th|number four|option 4)\b/.test(normalized) || /第四/.test(normalized)) return 3;
  if (/\b(fifth|5th|number five|option 5)\b/.test(normalized) || /第五/.test(normalized)) return 4;
  return 0;
};

const getLatestRecommendations = (messages = []) => {
  const latestModelMessage = [...messages]
    .reverse()
    .find((message) => message.role === 'model' && Array.isArray(message.structuredContent?.recommendations));
  return latestModelMessage?.structuredContent?.recommendations || [];
};

const buildReferencedRecommendation = (input, messages = []) => {
  if (!isRecommendationExplanationRequest(input)) return null;
  const recommendations = getLatestRecommendations(messages);
  if (!recommendations.length) return null;

  const recommendation = recommendations[Math.min(getReferencedRecommendationIndex(input), recommendations.length - 1)];
  if (!recommendation) return null;

  return {
    id: recommendation.id ?? null,
    menu_id: recommendation.menu_id ?? null,
    title: recommendation.title ?? recommendation.name ?? '',
    name: recommendation.name ?? recommendation.title ?? '',
    price: recommendation.price ?? null,
    price_breakdown: recommendation.price_breakdown ?? null,
    restaurant_name: recommendation.restaurant_name ?? recommendation.restaurantName ?? '',
    restaurantName: recommendation.restaurantName ?? recommendation.restaurant_name ?? '',
    reason: recommendation.reason ?? '',
    recommendationType: recommendation.recommendationType ?? null,
    distanceLabel: recommendation.distanceLabel ?? null,
    restaurants: recommendation.restaurants ?? [],
  };
};

export const useChatPage = (searchContext) => {
  const loggedIn = isLoggedIn();
  const appliedSearchRef = useRef(null);
  const autoRequestedSessionRef = useRef(new Set());
  const scrollRef = useRef(null);
  const userLocation = useUserLocation();

  const [inputValue, setInputValue] = useState('');
  const [sessions, setSessions] = useState(() => loadInitialSessions(loggedIn));
  const [activeSessionId, setActiveSessionId] = useState(() => loadInitialSessions(loggedIn)[0]?.id ?? null);

  const activeSession = sessions.find((session) => session.id === activeSessionId) || null;
  const currentMessages = useMemo(() => activeSession?.messages ?? EMPTY_MESSAGES, [activeSession]);

  const updateSessionMessages = useCallback(
    (sessionId, nextMessages, overrides = {}) => {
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
    },
    [loggedIn]
  );

  const { restoreConversation } = useMongoConversations({
    loggedIn,
    activeSessionId,
    sessions,
    setSessions,
    setActiveSessionId,
  });

  const { isLoading, pendingReply, hasPendingReply, runAssistantReply, setIsLoading, setPendingReply } = useAssistantReply({
    activeSession,
    loggedIn,
    sessions,
    updateSessionMessages,
    userLocation,
    setActiveSessionId,
  });

  useEffect(() => {
    if (!loggedIn) persistLocalSessions(sessions);
  }, [loggedIn, sessions]);

  useEffect(() => {
    const conversationId = searchContext?.conversationId;
    if (!conversationId || appliedSearchRef.current === `conversation:${conversationId}`) return;

    appliedSearchRef.current = `conversation:${conversationId}`;
    restoreConversation(conversationId);
  }, [restoreConversation, searchContext?.conversationId]);

  useEffect(() => {
    if (!searchContext || searchContext?.conversationId) return;

    const sourceKey = JSON.stringify(searchContext);
    if (appliedSearchRef.current === sourceKey) return;
    appliedSearchRef.current = sourceKey;

    queueMicrotask(() => {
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
        if (!targetSessionId || !targetMessages || autoRequestedSessionRef.current.has(targetSessionId)) return;

        autoRequestedSessionRef.current.add(targetSessionId);
        if (targetMessages.some((message) => message.role === 'model')) return;

        runAssistantReply({ sessionId: targetSessionId, baseMessages: targetMessages, existingTitle: targetTitle });
      });
    });
  }, [loggedIn, runAssistantReply, searchContext, userLocation]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [currentMessages, pendingReply]);

  const handleSendMessage = async (messageOverride) => {
    const sourceInput = typeof messageOverride === 'string' ? messageOverride : inputValue;
    const trimmedInput = sourceInput.trim();
    if (!trimmedInput) return;

    const baseSession = activeSession || createDraftSession({ source: loggedIn ? 'mongo' : 'local' });
    const targetSessionId = activeSession?.id ?? baseSession.id;
    if (hasPendingReply(targetSessionId)) return;

    const referencedRecommendation = buildReferencedRecommendation(trimmedInput, baseSession.messages ?? []);
    const userMessage = {
      id: createId(),
      role: 'user',
      content: trimmedInput,
      timestamp: Date.now(),
      ...(referencedRecommendation ? { referencedRecommendation } : {}),
    };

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

  const resetActiveDraftState = () => {
    setInputValue('');
    setPendingReply(null);
    setIsLoading(false);
  };

  const handleNewChat = () => {
    const draftSession = createDraftSession({ source: loggedIn ? 'mongo' : 'local' });

    setSessions((previousSessions) => [draftSession, ...previousSessions.filter((session) => !isEmptyDraftSession(session))]);
    setActiveSessionId(draftSession.id);
    resetActiveDraftState();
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
        resetActiveDraftState();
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
      clearLocalSessions();
    }

    setSessions([]);
    setActiveSessionId(null);
    resetActiveDraftState();
  };

  return {
    activeSessionId,
    currentMessages,
    defaultWelcomeMessage: DEFAULT_WELCOME_MESSAGE,
    handleApplySuggestion: setInputValue,
    handleSendMessage,
    inputValue,
    isLoading,
    pendingReply,
    pendingReplyLabel: getPendingReplyLabel(pendingReply),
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
