import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useChatPage } from '../../hooks/useChatPage.js';
import { requestChatResponse, requestConversationTitle } from '../../services/chatApi.js';
import { deleteConversation, getConversations } from '../../services/conversationApi.js';
import { isLoggedIn } from '../../utils/auth.js';
import { CHAT_STORAGE_KEY } from '../../constants/chat.js';

vi.mock('../../utils/auth.js', () => ({
  isLoggedIn: vi.fn(() => false),
  getToken: vi.fn(() => ''),
  getStoredUser: vi.fn(() => null),
}));

vi.mock('../../features/chat/hooks/useUserLocation.js', () => ({
  useUserLocation: () => ({ lat: -36.85, lng: 174.76 }),
}));

vi.mock('../../services/chatApi.js', () => ({
  requestChatResponse: vi.fn(),
  requestConversationTitle: vi.fn(),
}));

vi.mock('../../services/conversationApi.js', () => ({
  deleteConversation: vi.fn(),
  getConversationMessages: vi.fn(),
  getConversations: vi.fn(),
}));

describe('useChatPage', () => {
  it('loads guest sessions from localStorage', () => {
    isLoggedIn.mockReturnValue(false);
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify([
      { id: 's1', title: 'Saved', messages: [{ id: 'm1', role: 'user', content: 'ramen' }] },
    ]));

    const { result } = renderHook(() => useChatPage());

    expect(result.current.sessions[0]).toEqual(expect.objectContaining({ id: 's1', title: 'Saved' }));
    expect(result.current.activeSessionId).toBe('s1');
  });

  it('does not crash on broken guest storage', () => {
    isLoggedIn.mockReturnValue(false);
    localStorage.setItem(CHAT_STORAGE_KEY, '{not-json');

    const { result } = renderHook(() => useChatPage());

    expect(result.current.sessions).toEqual([]);
    expect(result.current.currentMessages).toEqual([]);
  });

  it('creates a draft session when starting a new chat', () => {
    const { result } = renderHook(() => useChatPage());

    act(() => result.current.handleNewChat());

    expect(result.current.sessions).toHaveLength(1);
    expect(result.current.activeSessionId).toBe(result.current.sessions[0].id);
  });

  it('sends a message and appends the assistant reply', async () => {
    requestChatResponse.mockResolvedValueOnce({ reply_text: 'Try ramen at Ramen Do.' });
    requestConversationTitle.mockResolvedValueOnce({ title: 'Ramen under 20' });
    const { result } = renderHook(() => useChatPage());

    act(() => {
      result.current.setInputValue('I want ramen under $20');
    });

    await act(async () => {
      await result.current.handleSendMessage();
    });

    expect(requestChatResponse).toHaveBeenCalled();
    expect(result.current.currentMessages).toEqual(expect.arrayContaining([
      expect.objectContaining({ role: 'user', content: 'I want ramen under $20' }),
      expect.objectContaining({ role: 'model', content: 'Try ramen at Ramen Do.' }),
    ]));
  });

  it('attaches the referenced card when asking why the first one', async () => {
    requestChatResponse
      .mockResolvedValueOnce({
        reply_text: 'I would start with this.',
        recommendations: [
          {
            menu_id: 'menu-1',
            title: 'Chicken Katsu Don',
            price: 13.5,
            restaurantName: 'Campus Bento',
            reason: 'It works as a cheap lunch near campus.',
          },
        ],
      })
      .mockResolvedValueOnce({ reply_text: 'Because it works as a cheap lunch near campus.' });
    requestConversationTitle.mockResolvedValueOnce({ title: 'Cheap lunch' });
    const { result } = renderHook(() => useChatPage());

    act(() => {
      result.current.setInputValue('Recommend me a cheap lunch near campus');
    });
    await act(async () => {
      await result.current.handleSendMessage();
    });

    act(() => {
      result.current.setInputValue('Why the first one?');
    });
    await act(async () => {
      await result.current.handleSendMessage();
    });

    const secondPayload = requestChatResponse.mock.calls.at(-1)[0];
    expect(secondPayload.at(-1)).toEqual(expect.objectContaining({
      role: 'user',
      content: 'Why the first one?',
      referencedRecommendation: expect.objectContaining({
        menu_id: 'menu-1',
        title: 'Chicken Katsu Don',
        reason: 'It works as a cheap lunch near campus.',
      }),
    }));
  });

  it('adds an error reply when the assistant request fails', async () => {
    requestChatResponse.mockRejectedValueOnce(new Error('failed'));
    const { result } = renderHook(() => useChatPage());

    act(() => result.current.setInputValue('hello'));
    await act(async () => {
      await result.current.handleSendMessage();
    });

    expect(result.current.currentMessages.at(-1)).toEqual(expect.objectContaining({
      role: 'model',
      content: expect.stringMatching(/wrong|try again/i),
    }));
  });

  it('auto-runs a homepage search context only once', async () => {
    requestChatResponse.mockResolvedValue({ reply_text: 'A nearby burger works.' });
    const searchContext = { category: 'burger', cuisineLabel: 'Burger', budget: 20, distanceLabel: 'Within 10 min' };
    const { rerender } = renderHook(({ context }) => useChatPage(context), {
      initialProps: { context: searchContext },
    });

    await waitFor(() => expect(requestChatResponse).toHaveBeenCalledTimes(1));
    rerender({ context: searchContext });
    expect(requestChatResponse).toHaveBeenCalledTimes(1);
  });

  it('clears local sessions for guest mode', async () => {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify([{ id: 's1', title: 'Saved', messages: [{ id: 'm1', role: 'user', content: 'x' }] }]));
    const { result } = renderHook(() => useChatPage());

    await act(async () => {
      await result.current.handleClearSessions();
    });

    expect(result.current.sessions).toEqual([]);
    expect(localStorage.getItem(CHAT_STORAGE_KEY)).toBe('[]');
  });

  it('deletes remote conversations in logged-in mode', async () => {
    isLoggedIn.mockReturnValue(true);
    getConversations.mockResolvedValueOnce({ data: [] });
    deleteConversation.mockResolvedValueOnce({});
    const { result } = renderHook(() => useChatPage());

    act(() => result.current.handleNewChat());
    await waitFor(() => expect(result.current.sessions).toHaveLength(1));
    act(() => {
      result.current.sessions[0].backendConversationId = 'remote-1';
    });

    await act(async () => {
      await result.current.handleDeleteSession(result.current.sessions[0].id);
    });

    expect(deleteConversation).toHaveBeenCalledWith('remote-1');
  });
});
