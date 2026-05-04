import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Login from '../../pages/Login.jsx';
import { loginWithGoogle, loginWithPassword } from '../../services/authApi.js';

const { navigate, login, authFlag } = vi.hoisted(() => ({
  navigate: vi.fn(),
  login: vi.fn(),
  authFlag: { current: false },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess, onError }) => (
    <div>
      <button type="button" onClick={() => onSuccess({ credential: 'google-token' })}>Google success</button>
      <button type="button" onClick={onError}>Google error</button>
    </div>
  ),
}));

vi.mock('../../hooks/useAuth.js', () => ({
  useAuth: () => ({ isAuthenticated: authFlag.current, login }),
}));

vi.mock('../../services/authApi.js', () => ({
  loginWithPassword: vi.fn(),
  loginWithGoogle: vi.fn(),
}));

const renderLogin = () => render(<MemoryRouter><Login /></MemoryRouter>);

describe('Login', () => {
  it('shows validation when fields are empty', async () => {
    renderLogin();
    fireEvent.submit(screen.getByRole('button', { name: /^Sign In$/i }).closest('form'));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter your email and password.');
  });

  it('logs in with email and password', async () => {
    loginWithPassword.mockResolvedValueOnce({ code: 200, data: { token: 'token', user: { email: 'a@test.com' } } });
    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), 'a@test.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /^Sign In$/i }));

    await waitFor(() => expect(loginWithPassword).toHaveBeenCalledWith({ email: 'a@test.com', password: 'secret123' }));
    expect(login).toHaveBeenCalledWith({ token: 'token', user: { email: 'a@test.com' } });
    expect(navigate).toHaveBeenCalledWith('/chat');
  });

  it('shows an error when password login fails', async () => {
    loginWithPassword.mockRejectedValueOnce(new Error('Wrong password'));
    renderLogin();

    await userEvent.type(screen.getByLabelText('Email'), 'a@test.com');
    await userEvent.type(screen.getByLabelText('Password'), 'bad');
    await userEvent.click(screen.getByRole('button', { name: /^Sign In$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong password');
  });

  it('links to forgot password', () => {
    renderLogin();
    expect(screen.getByRole('link', { name: /Forgot/i })).toHaveAttribute('href', '/forgot-password');
  });

  it('logs in with Google success and shows Google errors', async () => {
    loginWithGoogle.mockResolvedValueOnce({ code: 200, data: { token: 'gtoken', user: { email: 'g@test.com' } } });
    renderLogin();

    await userEvent.click(screen.getByRole('button', { name: 'Google success' }));
    await waitFor(() => expect(loginWithGoogle).toHaveBeenCalledWith({ idToken: 'google-token' }));
    expect(login).toHaveBeenCalledWith({ token: 'gtoken', user: { email: 'g@test.com' } });

    await userEvent.click(screen.getByRole('button', { name: 'Google error' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Google login failed. Please try again.');
  });

  it('redirects already authenticated users to chat', () => {
    authFlag.current = true;
    renderLogin();
    expect(navigate).toHaveBeenCalledWith('/chat');
    authFlag.current = false;
  });
});
