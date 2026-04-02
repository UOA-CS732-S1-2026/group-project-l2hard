import { useEffect, useState } from 'react';
import {
  CHAT_STORAGE_KEY,
  DEFAULT_CHAT_TITLE,
  DEFAULT_WELCOME_MESSAGE,
} from '../constants/chat.js';

const createId = () => crypto.randomUUID();

const createWelcomeMessage = () => ({
  id: createId(),
  role: 'model',
  content: DEFAULT_WELCOME_MESSAGE,
  timestamp: Date.now()
});

const createSession = () => ({
  id: createId(),
  title: DEFAULT_CHAT_TITLE,
  messages: [createWelcomeMessage()],
  updatedAt: Date.now(),
});

export const useChatSessions = () => {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);

  useEffect(() => {
    const savedSessions = localStorage.getItem(CHAT_STORAGE_KEY);

    if (!savedSessions) return;

    try {
      const parsedSessions = JSON.parse(savedSessions);
      setSessions(parsedSessions);

      if (parsedSessions.length > 0) {
        setActiveSessionId(parsedSessions[0].id);
      }
    } catch (error) {
      console.error('Failed to parse sessions', error);
    }
  }, []);

  const saveSessions = (nextSessions) => {
    setSessions(nextSessions);
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(nextSessions));
  };

  const handleNewChat = () => {
    const newSession = createSession();
    saveSessions([newSession, ...sessions]);
    setActiveSessionId(newSession.id);
  };

  useEffect(() => {
    if (sessions.length === 0) {
      handleNewChat();
    }
  }, [sessions]);

  const updateSession = (updatedSession) => {
    saveSessions(sessions.map((session) => (
      session.id === updatedSession.id ? updatedSession : session
    )));
  };

  const activeSession = sessions.find((session) => session.id === activeSessionId) || sessions[0] || null;

  return {
    activeSession,
    activeSessionId,
    sessions,
    setActiveSessionId,
    handleNewChat,
    updateSession,
  };
};
