/**
 * File responsibility: Manage assistant reply generation for chat sessions.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAT_ERROR_MESSAGE, DEFAULT_CHAT_TITLE } from '../../../constants/chat.js';
import { requestChatResponse, requestConversationTitle } from '../../../services/chatApi.js';
import {
  createId,
  stripLocalOnlyMessageData,
} from '../utils/chatSessionMapper.js';
import {
  logChatFailure,
  logUnexpectedAssistantResponse,
  validateAssistantResponseShape,
} from '../utils/chatAssistantResponse.js';
import { CONVERSATIONS_UPDATED_EVENT } from './useMongoConversations.js';

export const getPendingReplyLabel = (pendingReply) => {
  if (!pendingReply) return '';

  const labels = {
    parsing: 'Getting your request ready...',
    retrieval: 'Checking the best food and drink matches...',
    generation: 'Putting together a friendly answer...',
  };

  return labels[pendingReply.stage] || 'Thinking...';
};

const removeKey = (items, key) => {
  const next = { ...items };
  delete next[key];
  return next;
};

const buildVisibleAssistantContent = (data = {}) => {
  const replyText = String(data?.reply_text || '').trim();
  const followUpQuestion = String(data?.follow_up_question || '').trim();

  return [replyText, followUpQuestion]
    .filter(Boolean)
    .filter((part, index, parts) => parts.findIndex((item) => item === part) === index)
    .join('\n\n');
};

export const useAssistantReply = ({ activeSession, loggedIn, sessions, updateSessionMessages, userLocation, setActiveSessionId }) => {
  const [pendingReplies, setPendingReplies] = useState({});
  const activeSessionId = activeSession?.id ?? null;
  const activeSessionIdRef = useRef(activeSessionId);
  const retrievalTimersRef = useRef({});

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId;
  }, [activeSessionId]);

  useEffect(() => () => {
    Object.values(retrievalTimersRef.current).forEach(clearTimeout);
    retrievalTimersRef.current = {};
  }, []);

  const pendingReply = activeSessionId ? pendingReplies[activeSessionId] || null : null;
  const isLoading = Boolean(pendingReply);

  const clearPendingReply = useCallback((sessionId) => {
    const timer = retrievalTimersRef.current[sessionId];
    if (timer) {
      clearTimeout(timer);
      delete retrievalTimersRef.current[sessionId];
    }
    setPendingReplies((current) => removeKey(current, sessionId));
  }, []);

  const setPendingReplyForSession = useCallback((sessionId, nextPendingReply) => {
    setPendingReplies((current) => ({
      ...current,
      [sessionId]: nextPendingReply,
    }));
  }, []);

  const hasPendingReply = useCallback((sessionId) => Boolean(pendingReplies[sessionId]), [pendingReplies]);

  const setPendingReply = useCallback(
    (nextPendingReply) => {
      if (!activeSessionId) return;
      if (!nextPendingReply) {
        clearPendingReply(activeSessionId);
        return;
      }
      setPendingReplyForSession(activeSessionId, nextPendingReply);
    },
    [activeSessionId, clearPendingReply, setPendingReplyForSession]
  );

  const setIsLoading = useCallback(
    (nextIsLoading) => {
      if (!nextIsLoading && activeSessionId) clearPendingReply(activeSessionId);
    },
    [activeSessionId, clearPendingReply]
  );

  const generateTitle = useCallback(async (messages, fallbackTitle) => {
    try {
      const data = await requestConversationTitle(messages);
      return data.title || fallbackTitle;
    } catch (error) {
      console.error('Title generation failed', error);
      return fallbackTitle;
    }
  }, []);

  const runAssistantReply = useCallback(
    async ({ sessionId, baseMessages, existingTitle = DEFAULT_CHAT_TITLE }) => {
      setPendingReplyForSession(sessionId, { startedAt: Date.now(), stage: 'parsing' });
      retrievalTimersRef.current[sessionId] = setTimeout(() => {
        setPendingReplies((current) => (
          current[sessionId] ? { ...current, [sessionId]: { ...current[sessionId], stage: 'retrieval' } } : current
        ));
        delete retrievalTimersRef.current[sessionId];
      }, 700);

      try {
        const sessionBeforeRequest = sessions.find((session) => session.id === sessionId) || activeSession;
        const conversationId = sessionBeforeRequest?.backendConversationId || null;
        const apiMessages = stripLocalOnlyMessageData(baseMessages);
        const data = await requestChatResponse(apiMessages, {
          userLocation,
          sessionId: conversationId || sessionId,
          conversationId,
        });

        logUnexpectedAssistantResponse(validateAssistantResponseShape(data), data, sessionId);
        setPendingReplies((current) => (
          current[sessionId] ? { ...current, [sessionId]: { ...current[sessionId], stage: 'generation' } } : current
        ));

        const modelContent = buildVisibleAssistantContent(data);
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

        clearPendingReply(sessionId);
        updateSessionMessages(sessionId, nextMessages, { id: nextSessionId, backendConversationId });
        if (activeSessionIdRef.current === sessionId || activeSessionIdRef.current === nextSessionId) {
          setActiveSessionId(nextSessionId);
        }

        const sessionNeedsGeneratedTitle =
          (existingTitle ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
          baseMessages.filter((message) => message.role === 'user').length === 1;

        if (sessionNeedsGeneratedTitle && modelContent.trim()) {
          const newTitle = await generateTitle(stripLocalOnlyMessageData(baseMessages), DEFAULT_CHAT_TITLE);
          updateSessionMessages(nextSessionId, nextMessages, { title: newTitle, backendConversationId });
        }

        if (loggedIn) window.dispatchEvent(new Event(CONVERSATIONS_UPDATED_EVENT));
      } catch (error) {
        logChatFailure(error, sessionId, baseMessages);
        clearPendingReply(sessionId);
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
        clearPendingReply(sessionId);
      }
    },
    [activeSession, clearPendingReply, generateTitle, loggedIn, sessions, setActiveSessionId, setPendingReplyForSession, updateSessionMessages, userLocation]
  );

  return { isLoading, pendingReply, hasPendingReply, runAssistantReply, setIsLoading, setPendingReply };
};
