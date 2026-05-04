import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../../routes/ProtectedRoute.jsx';

const authState = vi.hoisted(() => ({ current: { loading: false, isAuthenticated: false } }));

vi.mock('../../hooks/useAuth.js', () => ({
  useAuth: () => authState.current,
}));

const renderRoute = (initialEntry = '/favorites') => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <Routes>
      <Route path="/login" element={<p>Login page</p>} />
      <Route path="/favorites" element={<ProtectedRoute><p>Protected content</p></ProtectedRoute>} />
    </Routes>
  </MemoryRouter>
);

describe('ProtectedRoute', () => {
  it('shows loading state while auth is loading', () => {
    authState.current = { loading: true, isAuthenticated: false };
    renderRoute();
    expect(screen.getByText(/Getting your Forkcast space ready/i)).toBeInTheDocument();
  });

  it('redirects guest users to login', () => {
    authState.current = { loading: false, isAuthenticated: false };
    renderRoute();
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('allows authenticated users', () => {
    authState.current = { loading: false, isAuthenticated: true };
    renderRoute();
    expect(screen.getByText('Protected content')).toBeInTheDocument();
  });
});
