import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ForgotPassword from '../../pages/ForgotPassword.jsx';
import { resetPasswordWithCode, sendPasswordResetCode } from '../../services/authApi.js';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('../../services/authApi.js', () => ({
  sendPasswordResetCode: vi.fn(),
  resetPasswordWithCode: vi.fn(),
}));

const renderForgot = () => render(<MemoryRouter><ForgotPassword /></MemoryRouter>);

const sendCode = async () => {
  sendPasswordResetCode.mockResolvedValueOnce({ msg: 'Password reset code sent.' });
  await userEvent.type(screen.getByLabelText('Email'), 'alan@test.com');
  await userEvent.click(screen.getByRole('button', { name: /Send reset code/i }));
  expect(await screen.findByText('Password reset code sent.')).toBeInTheDocument();
};

describe('ForgotPassword', () => {
  it('sends a reset code and moves to reset step', async () => {
    renderForgot();
    await sendCode();

    expect(sendPasswordResetCode).toHaveBeenCalledWith({ email: 'alan@test.com' });
    expect(screen.getByLabelText('Reset code')).toBeInTheDocument();
  });

  it('blocks mismatched passwords', async () => {
    renderForgot();
    await sendCode();

    await userEvent.type(screen.getByLabelText('Reset code'), '123456');
    await userEvent.type(screen.getByLabelText('New password'), 'secret123');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'different');
    await userEvent.click(screen.getByRole('button', { name: /Reset password/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.');
  });

  it('resets password successfully and navigates back to sign in', async () => {
    resetPasswordWithCode.mockResolvedValueOnce({});
    renderForgot();
    await sendCode();

    await userEvent.type(screen.getByLabelText('Reset code'), '123456');
    await userEvent.type(screen.getByLabelText('New password'), 'secret123');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /Reset password/i }));

    await waitFor(() => expect(resetPasswordWithCode).toHaveBeenCalledWith({
      email: 'alan@test.com',
      code: '123456',
      newPassword: 'secret123',
    }));
    expect(screen.getByText(/Password reset successful/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Back to sign in/i }));
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('resends the code from reset step', async () => {
    renderForgot();
    await sendCode();
    sendPasswordResetCode.mockResolvedValueOnce({ msg: 'Sent again' });

    await userEvent.click(screen.getByRole('button', { name: /Resend code/i }));

    await waitFor(() => expect(sendPasswordResetCode).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Sent again')).toBeInTheDocument();
  });

  it('shows API errors', async () => {
    sendPasswordResetCode.mockRejectedValueOnce(new Error('Cannot send'));
    renderForgot();

    await userEvent.type(screen.getByLabelText('Email'), 'alan@test.com');
    await userEvent.click(screen.getByRole('button', { name: /Send reset code/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot send');
  });
});
