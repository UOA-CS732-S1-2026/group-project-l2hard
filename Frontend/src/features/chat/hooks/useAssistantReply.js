/**
 * File responsibility: Manage assistant reply generation for chat sessions.
 */
import { useCallback, useState } from 'react';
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

export const useAssistantReply = ({ activeSession, loggedIn, sessions, updateSessionMessages, userLocation, setActiveSessionId }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [pendingReply, setPendingReply] = useState(null);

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
      setIsLoading(true);
      setPendingReply({ startedAt: Date.now(), stage: 'parsing' });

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
        updateSessionMessages(sessionId, nextMessages, { id: nextSessionId, backendConversationId });
        setActiveSessionId(nextSessionId);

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
    },
    [activeSession, generateTitle, loggedIn, sessions, setActiveSessionId, updateSessionMessages, userLocation]
  );

  return { isLoading, pendingReply, runAssistantReply, setIsLoading, setPendingReply };
};
