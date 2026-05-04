import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import PageChatMessages from '../../component/chat/PageChatMessages.jsx';
import { addFavoriteByMenuId } from '../../services/favoriteApi.js';
import { isLoggedIn } from '../../utils/auth.js';

const { navigate, showToast } = vi.hoisted(() => ({ navigate: vi.fn(), showToast: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('../../hooks/useToast.js', () => ({
  useToast: () => ({ showToast }),
}));

vi.mock('../../services/favoriteApi.js', () => ({
  addFavoriteByMenuId: vi.fn(),
}));

vi.mock('../../utils/auth.js', () => ({
  isLoggedIn: vi.fn(() => false),
}));

const renderMessages = (props = {}) => render(
  <MemoryRouter>
    <PageChatMessages
      messages={[]}
      onSuggestionClick={vi.fn()}
      pendingReply={null}
      pendingReplyLabel=""
      pendingReplyTimestamp={null}
      scrollRef={{ current: null }}
      {...props}
    />
  </MemoryRouter>
);

const structuredMessage = {
  id: 'a1',
  role: 'model',
  content: 'Here are options.',
  timestamp: Date.now(),
  structuredContent: {
    reply_text: 'Here are options.',
    recommendations: [
      {
        id: 'menu-1',
        title: 'Spicy Ramen',
        dish: 'Spicy Ramen',
        reason: 'Warm and filling',
        price: 18,
        restaurants: [{ name: 'Ramen Do', mapUrl: 'https://maps.example' }],
      },
    ],
  },
};

describe('PageChatMessages', () => {
  it('shows welcome state and applies suggestion clicks', async () => {
    const onSuggestionClick = vi.fn();
    renderMessages({ onSuggestionClick, welcomeMessage: 'Welcome test' });

    expect(screen.getByText('Hi, I’m Forkcast')).toBeInTheDocument();
    const firstSuggestion = screen.getAllByRole('button')[0];
    await userEvent.click(firstSuggestion);
    expect(onSuggestionClick).toHaveBeenCalledWith(firstSuggestion.textContent);
  });

  it('renders user and assistant markdown messages', () => {
    renderMessages({
      messages: [
        { id: 'u1', role: 'user', content: 'I want sushi', timestamp: Date.now() },
        { id: 'a1', role: 'model', content: '**Try sushi** near campus', timestamp: Date.now() },
      ],
    });

    expect(screen.getByText('I want sushi')).toBeInTheDocument();
    expect(screen.getByText('Try sushi')).toBeInTheDocument();
  });

  it('renders structured recommendation cards', () => {
    renderMessages({ messages: [structuredMessage] });

    expect(screen.getByText('Spicy Ramen')).toBeInTheDocument();
    expect(screen.getByText('Ramen Do')).toBeInTheDocument();
  });

  it('shows pending reply state', () => {
    renderMessages({
      messages: [{ id: 'u1', role: 'user', content: 'hello', timestamp: Date.now() }],
      pendingReply: { stage: 'generation' },
      pendingReplyLabel: 'Putting together a friendly answer...',
      pendingReplyTimestamp: Date.now(),
    });

    expect(screen.getByText('Putting together a friendly answer...')).toBeInTheDocument();
  });

  it('redirects guest users to login when saving a recommendation', async () => {
    isLoggedIn.mockReturnValue(false);
    renderMessages({ messages: [structuredMessage] });

    await userEvent.click(screen.getByRole('button', { name: /Save Spicy Ramen/i }));

    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('saves a favorite for logged-in users', async () => {
    isLoggedIn.mockReturnValue(true);
    addFavoriteByMenuId.mockResolvedValue({});
    renderMessages({ messages: [structuredMessage] });

    await userEvent.click(screen.getByRole('button', { name: /Save Spicy Ramen/i }));

    await waitFor(() => expect(addFavoriteByMenuId).toHaveBeenCalledWith(expect.objectContaining({ menuId: 'menu-1' })));
    expect(showToast).toHaveBeenCalledWith('Added to favorites.', 'success');
  });
});
