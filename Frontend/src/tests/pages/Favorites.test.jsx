import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Favorites from '../../pages/Favorites.jsx';
import { getFavorites, removeFavoriteByMenuId } from '../../services/favoriteApi.js';
import { isLoggedIn } from '../../utils/auth.js';

const { navigate, showToast } = vi.hoisted(() => ({ navigate: vi.fn(), showToast: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('../../component/layout/AppShell.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock('../../component/layout/PageHeader.jsx', () => ({ default: ({ title, action }) => <header><h1>{title}</h1>{action}</header> }));
vi.mock('../../component/RecommendationCard.jsx', () => ({
  default: ({ dish, onDelete }) => (
    <article>
      <h2>{dish}</h2>
      <button type="button" onClick={onDelete}>Card remove</button>
    </article>
  ),
}));
vi.mock('../../hooks/useToast.js', () => ({ useToast: () => ({ showToast }) }));
vi.mock('../../services/favoriteApi.js', () => ({ getFavorites: vi.fn(), removeFavoriteByMenuId: vi.fn() }));
vi.mock('../../utils/auth.js', () => ({ isLoggedIn: vi.fn(() => true) }));

const favoritePayload = {
  _id: 'fav-1',
  savedAt: '2026-05-01T00:00:00.000Z',
  menu: {
    _id: 'menu-1',
    name: 'Spicy Ramen',
    price: 18,
    rating: 4.7,
    restaurant: { name: 'Ramen Do', location: { distanceFromCampus: 800 } },
  },
};

const renderFavorites = () => render(<MemoryRouter><Favorites /></MemoryRouter>);

describe('Favorites', () => {
  it('shows sign-in state for guests', async () => {
    isLoggedIn.mockReturnValue(false);
    renderFavorites();

    expect(await screen.findByText('Sign in to view favorites')).toBeInTheDocument();
  });

  it('loads and renders favorite cards', async () => {
    isLoggedIn.mockReturnValue(true);
    getFavorites.mockResolvedValueOnce({ data: [favoritePayload] });
    renderFavorites();

    expect(await screen.findByText('Spicy Ramen')).toBeInTheDocument();
    expect(screen.getByText('Ramen Do')).toBeInTheDocument();
    expect(screen.getByText('Noodles')).toBeInTheDocument();
  });

  it('filters favorites by cuisine', async () => {
    getFavorites.mockResolvedValueOnce({ data: [favoritePayload] });
    renderFavorites();

    expect(await screen.findByText('Spicy Ramen')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Noodles' }));
    expect(screen.getByText('Spicy Ramen')).toBeInTheDocument();
  });

  it('removes a favorite after confirmation', async () => {
    window.confirm = vi.fn(() => true);
    getFavorites.mockResolvedValueOnce({ data: [favoritePayload] });
    removeFavoriteByMenuId.mockResolvedValueOnce({});
    renderFavorites();

    expect(await screen.findByText('Spicy Ramen')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(removeFavoriteByMenuId).toHaveBeenCalledWith('menu-1'));
    expect(showToast).toHaveBeenCalledWith('Removed from favorites.', 'success');
  });

  it('navigates to chat from Ask Forkcast', async () => {
    getFavorites.mockResolvedValueOnce({ data: [favoritePayload] });
    renderFavorites();

    expect(await screen.findByText('Spicy Ramen')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Ask Forkcast/i }));

    expect(navigate).toHaveBeenCalledWith('/chat', { state: expect.objectContaining({ prompt: expect.stringContaining('Spicy Ramen') }) });
  });

  it('shows an error state when loading fails', async () => {
    getFavorites.mockRejectedValueOnce(new Error('Failed load'));
    renderFavorites();

    expect(await screen.findByText('Could not load favorites')).toBeInTheDocument();
    expect(screen.getByText('Failed load')).toBeInTheDocument();
  });
});
