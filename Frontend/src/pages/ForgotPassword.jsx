import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { resetPasswordWithCode, sendPasswordResetCode } from '../services/authApi.js';

const STEPS = {
  EMAIL: 'email',
  RESET: 'reset',
  DONE: 'done',
};

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(STEPS.EMAIL);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const normalizedEmail = email.trim().toLowerCase();

  const handleSendCode = async (event) => {
    event.preventDefault();

    if (!normalizedEmail) {
      setError('Please enter your email.');
      return;
    }

    try {
      setStatus('loading');
      setError('');
      setMessage('');
      const result = await sendPasswordResetCode({ email: normalizedEmail });
      setStep(STEPS.RESET);
      setMessage(result?.msg || 'Password reset code sent.');
    } catch (sendError) {
      setError(sendError.message || 'Failed to send reset code.');
    } finally {
      setStatus('idle');
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (!code.trim() || !newPassword) {
      setError('Please enter the reset code and a new password.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setStatus('loading');
      setError('');
      setMessage('');
      await resetPasswordWithCode({
        email: normalizedEmail,
        code: code.trim(),
        newPassword,
      });
      setStep(STEPS.DONE);
      setMessage('Password reset successful. You can sign in now.');
    } catch (resetError) {
      setError(resetError.message || 'Failed to reset password.');
    } finally {
      setStatus('idle');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#fdf5e6] p-4 sm:p-6 lg:p-8 font-body relative overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <img src="/menu-bg.png" alt="" aria-hidden="true" className="w-full h-full object-cover" />
      </div>

      <div className="relative z-10 w-full max-w-xl rounded-3xl border border-white bg-white/75 p-8 shadow-[0_20px_70px_-15px_rgba(141,110,99,0.18)] backdrop-blur-xl sm:p-10">
        <Link to="/login" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-stone-500 transition hover:text-orange-600">
          <ArrowLeft size={16} /> Back to sign in
        </Link>

        <div className="mb-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-700 shadow-inner">
            {step === STEPS.DONE ? <CheckCircle2 size={28} /> : <ShieldCheck size={28} />}
          </div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-600">Account recovery</p>
          <h1 className="mt-2 font-brand text-3xl font-extrabold text-stone-900 sm:text-4xl">Reset password</h1>
          <p className="mt-3 text-sm font-medium leading-6 text-stone-600">
            Enter your email, get a short reset code, then create a new password.
          </p>
        </div>

        {error ? (
          <div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            {error}
          </div>
        ) : null}

        {message ? (
          <div role="status" className="mb-5 rounded-2xl border border-lime-200 bg-lime-50 px-4 py-3 text-sm font-bold text-lime-700">
            {message}
          </div>
        ) : null}

        {step === STEPS.EMAIL ? (
          <form onSubmit={handleSendCode} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-stone-700">Email</span>
              <div className="relative">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setError(''); }}
                  disabled={status === 'loading'}
                  className="w-full rounded-full border border-stone-200 bg-white py-4 pl-14 pr-6 text-sm outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300 disabled:opacity-70"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </label>

            <button type="submit" disabled={status === 'loading'} className="w-full rounded-full bg-gradient-to-r from-orange-500 to-orange-600 py-4 text-base font-bold text-white shadow-[0_10px_20px_-5px_rgba(249,115,22,0.3)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70">
              {status === 'loading' ? 'Sending code...' : 'Send reset code'}
            </button>
          </form>
        ) : null}

        {step === STEPS.RESET ? (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-stone-700">Reset code</span>
              <input
                value={code}
                onChange={(event) => { setCode(event.target.value); setError(''); }}
                disabled={status === 'loading'}
                className="w-full rounded-full border border-stone-200 bg-white px-6 py-4 text-sm font-bold tracking-[0.2em] outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300 disabled:opacity-70"
                placeholder="123456"
                inputMode="numeric"
                required
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-stone-700">New password</span>
              <div className="relative">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => { setNewPassword(event.target.value); setError(''); }}
                  disabled={status === 'loading'}
                  className="w-full rounded-full border border-stone-200 bg-white py-4 pl-14 pr-6 text-sm outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300 disabled:opacity-70"
                  required
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-bold text-stone-700">Confirm password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => { setConfirmPassword(event.target.value); setError(''); }}
                disabled={status === 'loading'}
                className="w-full rounded-full border border-stone-200 bg-white px-6 py-4 text-sm outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300 disabled:opacity-70"
                required
              />
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={handleSendCode} disabled={status === 'loading'} className="rounded-full border border-orange-200 bg-orange-50 px-5 py-3 text-sm font-bold text-orange-700 transition hover:bg-orange-100 disabled:opacity-70">
                Resend code
              </button>
              <button type="submit" disabled={status === 'loading'} className="flex-1 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 py-3 text-sm font-bold text-white shadow-[0_10px_20px_-5px_rgba(249,115,22,0.3)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70">
                {status === 'loading' ? 'Resetting...' : 'Reset password'}
              </button>
            </div>
          </form>
        ) : null}

        {step === STEPS.DONE ? (
          <button type="button" onClick={() => navigate('/login')} className="w-full rounded-full bg-gradient-to-r from-orange-500 to-orange-600 py-4 text-base font-bold text-white shadow-[0_10px_20px_-5px_rgba(249,115,22,0.3)] transition hover:-translate-y-0.5 hover:shadow-lg">
            Back to sign in
          </button>
        ) : null}
      </div>
    </div>
  );
}
