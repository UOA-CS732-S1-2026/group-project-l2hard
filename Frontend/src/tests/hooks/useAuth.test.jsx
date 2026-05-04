import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../context/AuthContext.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getCurrentUser } from '../../services/authApi.js';

vi.mock('../../services/authApi.js', () => ({
  getCurrentUser: vi.fn(),
}));

function AuthProbe() {
  const { user, token, isAuthenticated, isAdmin, login, logout, refreshCurrentUser, loading } = useAuth();
  return (
    <div>
      <p data-testid="loading">{String(loading)}</p>
      <p data-testid="token">{token}</p>
      <p data-testid="email">{user?.email || 'none'}</p>
      <p data-testid="authenticated">{String(isAuthenticated)}</p>
      <p data-testid="admin">{String(isAdmin)}</p>
      <button type="button" onClick={() => login({ token: 'new-token', user: { email: 'new@test.com', role: 'admin' } })}>login</button>
      <button type="button" onClick={logout}>logout</button>
      <button type="button" onClick={refreshCurrentUser}>refresh</button>
    </div>
  );
}

const renderAuth = () => render(<AuthProvider><AuthProbe /></AuthProvider>);

describe('AuthProvider and useAuth', () => {
  it('loads initial user and token from localStorage', async () => {
    localStorage.setItem('token', 'stored-token');
    localStorage.setItem('user', JSON.stringify({ email: 'stored@test.com', role: 'user' }));
    getCurrentUser.mockResolvedValueOnce({ data: { email: 'fresh@test.com', role: 'user' } });

    renderAuth();

    expect(screen.getByTestId('token')).toHaveTextContent('stored-token');
    expect(screen.getByTestId('email')).toHaveTextContent('stored@test.com');
    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('fresh@test.com'));
  });

  it('login saves auth and exposes admin state', async () => {
    getCurrentUser.mockResolvedValueOnce({ data: null });
    renderAuth();

    await userEvent.click(screen.getByRole('button', { name: 'login' }));

    expect(localStorage.getItem('token')).toBe('new-token');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('admin')).toHaveTextContent('true');
  });

  it('logout clears auth', async () => {
    localStorage.setItem('token', 'stored-token');
    localStorage.setItem('user', JSON.stringify({ email: 'stored@test.com' }));
    getCurrentUser.mockResolvedValueOnce({ data: { email: 'stored@test.com' } });
    renderAuth();

    await userEvent.click(screen.getByRole('button', { name: 'logout' }));

    expect(localStorage.getItem('token')).toBe(null);
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('refresh clears auth when /me fails', async () => {
    localStorage.setItem('token', 'bad-token');
    localStorage.setItem('user', JSON.stringify({ email: 'old@test.com' }));
    getCurrentUser.mockRejectedValue(new Error('401'));

    renderAuth();
    await userEvent.click(screen.getByRole('button', { name: 'refresh' }));

    await waitFor(() => expect(screen.getByTestId('authenticated')).toHaveTextContent('false'));
    expect(localStorage.getItem('token')).toBe(null);
  });

  it('syncs state from a forkcast-auth-change event', async () => {
    getCurrentUser.mockResolvedValueOnce({ data: null });
    renderAuth();

    localStorage.setItem('token', 'event-token');
    localStorage.setItem('user', JSON.stringify({ email: 'event@test.com' }));
    act(() => {
      window.dispatchEvent(new Event('forkcast-auth-change'));
    });

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('event@test.com'));
  });
});
