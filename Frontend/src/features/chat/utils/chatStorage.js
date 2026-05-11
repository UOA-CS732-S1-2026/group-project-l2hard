/**
 * File responsibility: Read and persist guest chat sessions in localStorage.
 */
import { CHAT_STORAGE_KEY } from '../../../constants/chat.js';
import { isEmptyDraftSession, normalizeSession } from './chatSessionMapper.js';

export const loadLocalSessions = () => {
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

export const persistLocalSessions = (sessions = []) => {
  const persistedSessions = sessions.filter((session) => !isEmptyDraftSession(session));
  localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(persistedSessions));
};

export const clearLocalSessions = () => {
  localStorage.removeItem(CHAT_STORAGE_KEY);
};
