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
    expect(getPendingReplyLabel({ stage: 'retrieval' })).toBe('Checking nearby menus...');
    expect(getPendingReplyLabel({ stage: 'unknown' })).toBe('Forkcast agent is working...');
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

  it('keeps follow-up questions visible with assistant reply text', async () => {
    requestChatResponse.mockResolvedValueOnce({
      reply_text: 'Got it, you want salad and a drink.',
      follow_up_question: 'What drink do you want with it?',
      recommendations: [],
    });

    const { result, updateSessionMessages } = renderReplyHook();

    await act(async () => {
      await result.current.runAssistantReply({ sessionId: 'local-1', baseMessages, existingTitle: 'Salad combo' });
    });

    expect(updateSessionMessages).toHaveBeenCalledWith('local-1', expect.arrayContaining([
      expect.objectContaining({
        role: 'model',
        content: 'Got it, you want salad and a drink.\n\nWhat drink do you want with it?',
      }),
    ]), expect.any(Object));
  });

  it('keeps compact structured recommendations in API context for follow-up questions', async () => {
    requestChatResponse.mockResolvedValueOnce({ reply_text: 'Because it fits your earlier request.' });
    const followUpMessages = [
      {
        id: 'm1',
        role: 'model',
        content: 'I would start with this.',
        structuredContent: {
          reply_text: 'I would start with this.',
          recommendations: [
            {
              menu_id: 'menu-1',
              title: 'Chicken Katsu Don',
              price: 13.5,
              restaurantName: 'Campus Bento',
              reason: 'It works as a cheap lunch near campus.',
              imageUrl: '/large-local-only-image.png',
            },
          ],
          aiMeta: { traceId: 'local-only' },
        },
        aiMeta: { traceId: 'local-only' },
        timestamp: 1,
      },
      { id: 'u2', role: 'user', content: 'Why the first one?', timestamp: 2 },
    ];

    const { result } = renderReplyHook();

    await act(async () => {
      await result.current.runAssistantReply({ sessionId: 'local-1', baseMessages: followUpMessages, existingTitle: 'Lunch' });
    });

    expect(requestChatResponse).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        role: 'model',
        structuredContent: expect.objectContaining({
          recommendations: [
            expect.objectContaining({
              menu_id: 'menu-1',
              title: 'Chicken Katsu Don',
              restaurantName: 'Campus Bento',
              reason: 'It works as a cheap lunch near campus.',
            }),
          ],
        }),
      }),
    ]), expect.any(Object));
    expect(requestChatResponse.mock.calls.at(-1)[0][0].structuredContent.recommendations[0].imageUrl).toBeUndefined();
    expect(requestChatResponse.mock.calls.at(-1)[0][0].aiMeta).toBeUndefined();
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
