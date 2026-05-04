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

const useInitialChatSessions = (loggedIn) => {
  const initialSessionsRef = useRef(null);

  if (!initialSessionsRef.current) {
    initialSessionsRef.current = loggedIn ? [] : loadLocalSessions();
  }

  return initialSessionsRef.current;
};

export const useChatPage = (searchContext) => {
  const loggedIn = isLoggedIn();
  const initialSessions = useInitialChatSessions(loggedIn);
  const appliedSearchRef = useRef(null);
  const autoRequestedSessionRef = useRef(new Set());
  const scrollRef = useRef(null);
  const emptyMessagesRef = useRef([]);
  const userLocation = useUserLocation();

  const [inputValue, setInputValue] = useState('');
  const [sessions, setSessions] = useState(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState(initialSessions[0]?.id ?? null);

  const activeSession = sessions.find((session) => session.id === activeSessionId) || null;
  const currentMessages = useMemo(() => activeSession?.messages ?? emptyMessagesRef.current, [activeSession]);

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

  const { isLoading, pendingReply, runAssistantReply, setIsLoading, setPendingReply } = useAssistantReply({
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
  }, [loggedIn, runAssistantReply, searchContext, userLocation]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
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
