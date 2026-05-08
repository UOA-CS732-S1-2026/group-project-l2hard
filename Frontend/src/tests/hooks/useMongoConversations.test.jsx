import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CONVERSATIONS_UPDATED_EVENT, useMongoConversations } from '../../features/chat/hooks/useMongoConversations.js';
import { getConversationMessages, getConversations } from '../../services/conversationApi.js';

vi.mock('../../services/conversationApi.js', () => ({
  getConversations: vi.fn(),
  getConversationMessages: vi.fn(),
}));

describe('useMongoConversations', () => {
  it('does nothing for guest users', async () => {
    renderHook(() => useMongoConversations({
      loggedIn: false,
      activeSessionId: null,
      sessions: [],
      setSessions: vi.fn(),
      setActiveSessionId: vi.fn(),
    }));

    expect(getConversations).not.toHaveBeenCalled();
  });

  it('loads and maps remote conversations for logged-in users', async () => {
    getConversations.mockResolvedValueOnce({
      data: [{ id: 'c1', title: 'Lunch', lastMessage: 'Ramen', updatedAt: '2026-05-01T00:00:00.000Z' }],
    });
    const setSessions = vi.fn((updater) => updater([]));
    const setActiveSessionId = vi.fn();

    renderHook(() => useMongoConversations({
      loggedIn: true,
      activeSessionId: null,
      sessions: [],
      setSessions,
      setActiveSessionId,
    }));

    await waitFor(() => expect(getConversations).toHaveBeenCalled());
    expect(setSessions).toHaveBeenCalled();
    const mapped = setSessions.mock.calls[0][0]([]);
    expect(mapped[0]).toEqual(expect.objectContaining({ id: 'c1', backendConversationId: 'c1', title: 'Lunch' }));
  });

  it('restores a conversation by id', async () => {
    getConversationMessages.mockResolvedValueOnce({
      data: {
        conversation: { id: 'c2', title: 'Saved chat' },
        messages: [{ id: 'm1', role: 'assistant', content: 'Try sushi', createdAt: '2026-05-01T00:00:00.000Z' }],
      },
    });
    const setSessions = vi.fn((updater) => updater([]));
    const setActiveSessionId = vi.fn();

    const { result } = renderHook(() => useMongoConversations({
      loggedIn: true,
      activeSessionId: null,
      sessions: [],
      setSessions,
      setActiveSessionId,
    }));

    await result.current.restoreConversation('c2');

    expect(getConversationMessages).toHaveBeenCalledWith('c2');
    const restored = setSessions.mock.calls.at(-1)[0]([])[0];
    expect(restored).toEqual(expect.objectContaining({ id: 'c2', title: 'Saved chat' }));
    expect(restored.messages[0]).toEqual(expect.objectContaining({ role: 'model', content: 'Try sushi' }));
    expect(setActiveSessionId).toHaveBeenCalledWith('c2');
  });

  it('refreshes when the conversations updated event fires', async () => {
    getConversations.mockResolvedValue({ data: [] });
    renderHook(() => useMongoConversations({
      loggedIn: true,
      activeSessionId: null,
      sessions: [],
      setSessions: vi.fn(),
      setActiveSessionId: vi.fn(),
    }));

    await waitFor(() => expect(getConversations).toHaveBeenCalledTimes(1));
    window.dispatchEvent(new Event(CONVERSATIONS_UPDATED_EVENT));
    await waitFor(() => expect(getConversations).toHaveBeenCalledTimes(2));
  });
});
