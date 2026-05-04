import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Register from '../../pages/Register.jsx';
import { sendRegisterCode, verifyCodeAndRegister } from '../../services/authApi.js';

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('../../services/authApi.js', () => ({
  sendRegisterCode: vi.fn(),
  verifyCodeAndRegister: vi.fn(),
}));

const renderRegister = () => render(<MemoryRouter><Register /></MemoryRouter>);

const fillIdentityFields = async () => {
  await userEvent.type(screen.getByLabelText('Username'), 'Alan');
  await userEvent.type(screen.getByLabelText('Email Address'), 'alan@test.com');
  await userEvent.type(screen.getByLabelText('Password'), 'secret123');
  await userEvent.type(screen.getByLabelText('Confirm Password'), 'secret123');
};

const sendCodeAndFillVerification = async () => {
  sendRegisterCode.mockResolvedValueOnce({ code: 200, msg: 'Code sent' });
  await userEvent.click(screen.getByRole('button', { name: /Send Code/i }));
  expect(await screen.findByLabelText('Verification Code')).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Verification Code'), '123456');
};

describe('Register', () => {
  it('sends a verification code', async () => {
    sendRegisterCode.mockResolvedValueOnce({ code: 200, msg: 'Code sent' });
    renderRegister();

    await fillIdentityFields();
    await userEvent.click(screen.getByRole('button', { name: /Send Code/i }));

    await waitFor(() => expect(sendRegisterCode).toHaveBeenCalledWith({ email: 'alan@test.com' }));
    expect(screen.getByRole('status')).toHaveTextContent('Verification code sent to your email.');
  });

  it('validates required registration fields', async () => {
    renderRegister();
    fireEvent.submit(screen.getByRole('button', { name: /Create Account/i }).closest('form'));
    expect(screen.getByRole('alert')).toHaveTextContent(/verification code first/i);
  });

  it('shows admin setup code only when admin role is selected', async () => {
    renderRegister();

    expect(screen.queryByLabelText('Admin Setup Code')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Admin' }));
    expect(screen.getByLabelText('Admin Setup Code')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Normal User' }));
    expect(screen.queryByLabelText('Admin Setup Code')).not.toBeInTheDocument();
  });

  it('registers a normal user successfully', async () => {
    verifyCodeAndRegister.mockResolvedValueOnce({ code: 201, msg: 'Registered' });
    renderRegister();

    await fillIdentityFields();
    await sendCodeAndFillVerification();
    await userEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => expect(verifyCodeAndRegister).toHaveBeenCalledWith(expect.objectContaining({
      email: 'alan@test.com',
      username: 'Alan',
      code: '123456',
      role: 'user',
    })));

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/login'), { timeout: 1500 });
  });

  it('registers an admin with setup code', async () => {
    verifyCodeAndRegister.mockResolvedValueOnce({ code: 201 });
    renderRegister();

    await fillIdentityFields();
    await userEvent.click(screen.getByRole('button', { name: 'Admin' }));
    await userEvent.type(screen.getByLabelText('Admin Setup Code'), 'admin-code');
    await sendCodeAndFillVerification();
    await userEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => expect(verifyCodeAndRegister).toHaveBeenCalledWith(expect.objectContaining({
      role: 'admin',
      adminSetupCode: 'admin-code',
    })));
  });

  it('shows API errors', async () => {
    verifyCodeAndRegister.mockRejectedValueOnce(new Error('Register failed'));
    renderRegister();

    await fillIdentityFields();
    await sendCodeAndFillVerification();
    await userEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Register failed');
  });
});
