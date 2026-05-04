import React, { useEffect, useState } from 'react';

import { Link, useNavigate } from 'react-router-dom';
import { User, Lock, ArrowLeft } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { loginWithPassword, loginWithGoogle } from '../services/authApi.js';
import { useAuth } from '../context/AuthContext.jsx';

const Login = () => {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/chat');
    }
  }, [isAuthenticated, navigate]);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    setErrorMessage('');
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password.trim()) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage('');

      const result = await loginWithPassword({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (result.code === 200 && result.data?.token) {
        login({
          token: result.data.token,
          user: result.data.user,
        });
        navigate('/chat');
        return;
      }

      setErrorMessage(result.msg || 'Login failed. Please try again.');
    } catch (error) {
      console.error('Login failed:', error);
      setErrorMessage(error.message || 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setIsSubmitting(true);
      setErrorMessage('');

      const result = await loginWithGoogle({
        idToken: credentialResponse.credential,
      });

      if (result.code === 200 && result.data?.token) {
        login({
          token: result.data.token,
          user: result.data.user,
        });
        navigate('/chat');
        return;
      }

      setErrorMessage(result.msg || 'Google login failed. Please try again.');
    } catch (error) {
      console.error('Google login failed:', error);
      setErrorMessage(error.message || 'Google login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    console.error('Google login failed');
    setErrorMessage('Google login failed. Please try again.');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#fdf5e6] p-4 sm:p-6 lg:p-8 font-sans relative overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <img
          src="/menu-bg.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="bg-white/70 backdrop-blur-xl w-full max-w-6xl rounded-3xl lg:rounded-[2rem] shadow-[0_20px_70px_-15px_rgba(141,110,99,0.15)] overflow-hidden flex flex-col lg:flex-row z-10 border border-white">
        <div className="hidden lg:flex lg:w-1/2 relative bg-orange-950 p-12 flex-col justify-between overflow-hidden">
          <img
            src="/menu-bg.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-60"
          />
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white text-2xl shadow-inner">
              🍜
            </div>
            <span className="text-3xl font-bold tracking-tight text-white">Forkcast</span>
          </div>
          <div className="relative z-10 mb-10">
            <h2 className="text-5xl font-extrabold text-white leading-tight tracking-tight mb-4">
              Welcome <span className="text-orange-400">Back</span>
            </h2>
            <p className="text-white/80 text-lg max-w-md">
              Your saved preferences and food history are ready.
            </p>
          </div>
        </div>

        <div className="w-full lg:w-1/2 p-8 sm:p-12 lg:p-16 bg-white/60">
          <div className="max-w-md mx-auto">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-stone-500 hover:text-orange-600 transition-colors mb-8 font-semibold text-sm group"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
              Back to Home
            </Link>

            <h1 className="text-3xl lg:text-4xl font-extrabold text-stone-900 tracking-tight mb-2 lg:mb-3">
              Sign In
            </h1>
            <p className="text-sm lg:text-base text-stone-600 mb-8 lg:mb-10">
              Enter your details below to access your account.
            </p>

            {errorMessage ? (
              <div role="alert" className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {errorMessage}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-5 lg:space-y-6">
              <div className="relative">
                <label htmlFor="login-email" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                  Email
                </label>
                <div className="relative group">
                  <User
                    className="absolute left-5 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-orange-500 transition-colors"
                    size={20}
                  />
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    disabled={isSubmitting}
                    className="w-full pl-14 pr-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 focus:border-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                  />
                </div>
              </div>

              <div className="relative">
                <div className="flex justify-between items-center mb-2 px-1">
                  <label htmlFor="login-password" className="block text-sm font-bold text-stone-700">
                    Password
                  </label>
                  <a
                    href="#"
                    aria-label="Password reset is not available yet"
                    className="text-xs text-orange-600 font-semibold hover:text-orange-700"
                  >
                    Forgot?
                  </a>
                </div>
                <div className="relative group">
                  <Lock
                    className="absolute left-5 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-orange-500 transition-colors"
                    size={20}
                  />
                  <input
                    id="login-password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    disabled={isSubmitting}
                    className="w-full pl-14 pr-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 focus:border-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3.5 lg:py-4 rounded-full font-bold text-base lg:text-lg hover:shadow-lg hover:shadow-orange-500/30 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 mt-6 lg:mt-8 shadow-[0_10px_20px_-5px_rgba(249,115,22,0.3)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>

              <div className="mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-stone-200"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-stone-500 text-xs lg:text-sm">
                      Or continue with
                    </span>
                  </div>
                </div>

                <div className="mt-4 w-full">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    theme="outline"
                    size="large"
                    text="continue_with"
                    shape="rectangular"
                    width="100%"
                  />
                </div>
              </div>
            </form>

            <p className="text-center text-stone-600 mt-8 lg:mt-10 text-xs lg:text-sm">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="text-orange-600 font-bold hover:text-orange-700 underline underline-offset-2"
              >
                Create one for free
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;