import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import AdminRoute from '../../routes/AdminRoute.jsx';

const { authState, refreshCurrentUser } = vi.hoisted(() => ({
  authState: { current: { loading: false, isAuthenticated: false, isAdmin: false } },
  refreshCurrentUser: vi.fn(() => Promise.resolve(null)),
}));

vi.mock('../../hooks/useAuth.js', () => ({
  useAuth: () => ({ ...authState.current, refreshCurrentUser }),
}));

const renderRoute = () => render(
  <MemoryRouter initialEntries={["/admin"]}>
    <Routes>
      <Route path="/" element={<p>Home page</p>} />
      <Route path="/login" element={<p>Login page</p>} />
      <Route path="/admin" element={<AdminRoute><p>Admin content</p></AdminRoute>} />
    </Routes>
  </MemoryRouter>
);

describe('AdminRoute', () => {
  it('calls refresh before deciding access', async () => {
    authState.current = { loading: false, isAuthenticated: true, isAdmin: true };
    renderRoute();
    await waitFor(() => expect(refreshCurrentUser).toHaveBeenCalled());
    expect(screen.getByText('Admin content')).toBeInTheDocument();
  });

  it('shows loading while checking access', () => {
    authState.current = { loading: true, isAuthenticated: true, isAdmin: true };
    renderRoute();
    expect(screen.getByText(/Verifying your admin role/i)).toBeInTheDocument();
  });

  it('redirects guest users to login after check', async () => {
    authState.current = { loading: false, isAuthenticated: false, isAdmin: false };
    renderRoute();
    await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument());
  });

  it('redirects normal users to home', async () => {
    authState.current = { loading: false, isAuthenticated: true, isAdmin: false };
    renderRoute();
    await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument());
  });
});
