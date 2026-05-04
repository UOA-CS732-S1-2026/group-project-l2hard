import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAssistantReply, getPendingReplyLabel } from '../../features/chat/hooks/useAssistantReply.js';
import { requestChatResponse, requestConversationTitle } from '../../services/chatApi.js';

vi.mock('../../services/chatApi.js', () => ({
  requestChatResponse: vi.fn(),
  requestConversationTitle: vi.fn(),
}));

describe('useAssistantReply', () => {
  const baseMessages = [{ id: 'u1', role: 'user', content: 'ramen under $20', timestamp: 1 }];

  const renderReplyHook = (overrides = {}) => {
    const updateSessionMessages = vi.fn();
    const setActiveSessionId = vi.fn();
    const hook = renderHook(() =>
      useAssistantReply({
        activeSession: { id: 'local-1', backendConversationId: null },
        loggedIn: false,
        sessions: [{ id: 'local-1', backendConversationId: null }],
        updateSessionMessages,
        userLocation: { lat: -36.85, lng: 174.76 },
        setActiveSessionId,
        ...overrides,
      })
    );
    return { ...hook, updateSessionMessages, setActiveSessionId };
  };

  it('returns readable pending reply labels', () => {
    expect(getPendingReplyLabel(null)).toBe('');
    expect(getPendingReplyLabel({ stage: 'retrieval' })).toMatch(/Checking/);
    expect(getPendingReplyLabel({ stage: 'unknown' })).toBe('Thinking...');
  });

  it('adds a model message from a successful structured response', async () => {
    requestChatResponse.mockResolvedValueOnce({
      reply_text: 'Try ramen from Ramen Do.',
      conversationId: 'remote-1',
      aiMeta: { source: 'test' },
    });
    requestConversationTitle.mockResolvedValueOnce({ title: 'Ramen plan' });

    const { result, updateSessionMessages, setActiveSessionId } = renderReplyHook({ loggedIn: true });

    await act(async () => {
      await result.current.runAssistantReply({ sessionId: 'local-1', baseMessages, existingTitle: 'New Chat' });
    });

    expect(requestChatResponse).toHaveBeenCalledWith(baseMessages, expect.objectContaining({
      userLocation: { lat: -36.85, lng: 174.76 },
      sessionId: 'local-1',
      conversationId: null,
    }));
    expect(updateSessionMessages).toHaveBeenCalledWith('local-1', expect.arrayContaining([
      expect.objectContaining({ role: 'model', content: 'Try ramen from Ramen Do.' }),
    ]), expect.objectContaining({ id: 'remote-1', backendConversationId: 'remote-1' }));
    expect(setActiveSessionId).toHaveBeenCalledWith('remote-1');
  });

  it('adds a safe error message when the chat API fails', async () => {
    requestChatResponse.mockRejectedValueOnce(new Error('network down'));
    const { result, updateSessionMessages } = renderReplyHook();

    await act(async () => {
      await result.current.runAssistantReply({ sessionId: 'local-1', baseMessages, existingTitle: 'Ramen' });
    });

    expect(updateSessionMessages).toHaveBeenCalledWith('local-1', expect.arrayContaining([
      expect.objectContaining({ role: 'model', content: expect.stringMatching(/wrong|try again/i) }),
    ]));
    expect(result.current.isLoading).toBe(false);
  });

  it('exposes loading and pending state while a reply is running', async () => {
    let resolveChat;
    requestChatResponse.mockReturnValueOnce(new Promise((resolve) => { resolveChat = resolve; }));
    const { result } = renderReplyHook();

    act(() => {
      void result.current.runAssistantReply({ sessionId: 'local-1', baseMessages, existingTitle: 'Ramen' });
    });

    await waitFor(() => expect(result.current.isLoading).toBe(true));
    expect(result.current.pendingReply).toEqual(expect.objectContaining({ stage: 'parsing' }));

    await act(async () => {
      resolveChat({ reply_text: 'Done.' });
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.pendingReply).toBe(null);
  });
});
