/**
 * File responsibility: Sync logged-in chat sessions with backend conversations.
 */
import { useCallback, useEffect } from 'react';
import { getConversationMessages, getConversations } from '../../../services/conversationApi.js';
import {
  getConversationTitle,
  isUnsyncedMongoSession,
  mapConversationToSession,
  mapStoredMessagesToUi,
  normalizeSession,
} from '../utils/chatSessionMapper.js';

export const CONVERSATIONS_UPDATED_EVENT = 'forkcast:conversations-updated';

export const useMongoConversations = ({ loggedIn, activeSessionId, sessions, setSessions, setActiveSessionId }) => {
  const refreshMongoSessions = useCallback(async () => {
    if (!loggedIn) return;

    try {
      const result = await getConversations();
      const conversations = Array.isArray(result?.data) ? result.data : [];

      setSessions((previousSessions) => {
        const mappedSessions = conversations.map((conversation) => mapConversationToSession(conversation, previousSessions));
        const unsyncedSessions = previousSessions.filter(isUnsyncedMongoSession);
        const nextSessions = [
          ...unsyncedSessions,
          ...mappedSessions.filter(
            (session) =>
              !unsyncedSessions.some(
                (draft) => draft.id === session.id || draft.backendConversationId === session.backendConversationId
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
  }, [activeSessionId, loggedIn, setActiveSessionId, setSessions]);

  const restoreConversation = useCallback(
    async (conversationId) => {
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
    },
    [setActiveSessionId, setSessions]
  );

  useEffect(() => {
    if (!loggedIn) return undefined;

    refreshMongoSessions();
    const handleUpdate = () => refreshMongoSessions();
    window.addEventListener(CONVERSATIONS_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(CONVERSATIONS_UPDATED_EVENT, handleUpdate);
  }, [loggedIn, refreshMongoSessions]);

  useEffect(() => {
    if (!loggedIn) return;

    const session = sessions.find((item) => item.id === activeSessionId);
    if (!session?.backendConversationId || session.messages.length > 0) return;

    restoreConversation(session.backendConversationId);
  }, [activeSessionId, loggedIn, restoreConversation, sessions]);

  return { refreshMongoSessions, restoreConversation };
};
