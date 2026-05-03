import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { sendRegisterCode, verifyCodeAndRegister } from '../services/authApi.js';

const cuisineOptions = [
  { id: 'burger', icon: '🍔', label: 'Burger' },
  { id: 'sandwich', icon: '🥪', label: 'Sandwich' },
  { id: 'pizza', icon: '🍕', label: 'Pizza' },
  { id: 'sushi', icon: '🍣', label: 'Sushi' },
  { id: 'pasta', icon: '🍝', label: 'Pasta' },
  { id: 'noodles', icon: '🍜', label: 'Noodles' },
];

const distanceOptions = [
  { value: '5', label: 'Within 5 min walk' },
  { value: '10', label: 'Within 10 min walk' },
  { value: '15', label: 'Within 15 min walk' },
  { value: '20', label: 'Within 20 min walk' },
];

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    userName: '',
    email: '',
    password: '',
    confirmPassword: '',
    verificationCode: '',
    cuisine: 'noodles',
    distance: '10',
    role: 'user',
    adminSetupCode: '',
  });

  const [isCuisineOpen, setIsCuisineOpen] = useState(false);
  const [isDistanceOpen, setIsDistanceOpen] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const cuisineRef = useRef(null);
  const distanceRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (cuisineRef.current && !cuisineRef.current.contains(event.target)) {
        setIsCuisineOpen(false);
      }
      if (distanceRef.current && !distanceRef.current.contains(event.target)) {
        setIsDistanceOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChange = (e) => {
    setErrorMessage('');
    setSuccessMessage('');
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSendCode = async () => {
    if (!formData.email.trim()) {
      setErrorMessage('Please enter your email first.');
      return;
    }

    if (!formData.userName.trim()) {
      setErrorMessage('Please enter your username first.');
      return;
    }

    if (!formData.password || !formData.confirmPassword) {
      setErrorMessage('Please enter and confirm your password first.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (formData.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    try {
      setIsSendingCode(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await sendRegisterCode({
        email: formData.email.trim(),
      });

      if (result.code === 200) {
        setCodeSent(true);
        setSuccessMessage('Verification code sent to your email.');
        return;
      }

      setErrorMessage(result.msg || 'Failed to send verification code.');
    } catch (error) {
      console.error('Send code failed:', error);
      setErrorMessage(error.message || 'Failed to send verification code.');
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!codeSent) {
      setErrorMessage('Please send and receive the verification code first.');
      return;
    }

    if (!formData.verificationCode.trim()) {
      setErrorMessage('Please enter the verification code.');
      return;
    }

    if (!formData.userName.trim() || !formData.email.trim() || !formData.password) {
      setErrorMessage('Please complete all required fields.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    try {
      setIsRegistering(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await verifyCodeAndRegister({
        email: formData.email.trim(),
        code: formData.verificationCode.trim(),
        username: formData.userName.trim(),
        password: formData.password,
        avatar: '',
        role: formData.role,
        adminSetupCode: formData.adminSetupCode.trim(),
      });

      if (result.code === 201 || result.code === 200) {
        setSuccessMessage('Registration successful! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 1000);
        return;
      }

      setErrorMessage(result.msg || 'Registration failed.');
    } catch (error) {
      console.error('Register failed:', error);
      setErrorMessage(error.message || 'Registration failed.');
    } finally {
      setIsRegistering(false);
    }
  };

  const currentCuisine = cuisineOptions.find((c) => c.id === formData.cuisine);
  const currentDistance = distanceOptions.find((d) => d.value === formData.distance);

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
        <div className="hidden lg:flex lg:w-1/2 relative bg-amber-950 p-12 flex-col justify-between overflow-hidden">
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
              Create your <span className="text-orange-400">Forkcast</span> account
            </h2>
            <p className="text-white/80 text-lg max-w-md">
              Save preferences and get faster campus food recommendations.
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
              Create Account
            </h1>
            <p className="text-sm lg:text-base text-stone-600 mb-8 lg:mb-10">
              Sign up in seconds to personalize your food recommendations.
            </p>

            {errorMessage ? (
              <div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {errorMessage}
              </div>
            ) : null}

            {successMessage ? (
              <div role="status" aria-live="polite" className="mb-5 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                {successMessage}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-5 lg:space-y-6">
              <div>
                <label htmlFor="register-username" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                  Username
                </label>
                <input
                    id="register-username"
                  type="text"
                  name="userName"
                  value={formData.userName}
                  onChange={handleChange}
                  required
                  disabled={isSendingCode || isRegistering}
                  className="w-full px-5 lg:px-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 focus:border-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                />
              </div>

              <div>
                <label htmlFor="register-email" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                  Email Address
                </label>
                <div className="flex gap-2">
                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    disabled={isSendingCode || isRegistering || codeSent}
                    className="flex-1 px-5 lg:px-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 focus:border-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                  />
                  <button
                    type="button"
                    onClick={handleSendCode}
                    disabled={isSendingCode || isRegistering}
                    className="shrink-0 px-4 lg:px-5 rounded-full bg-orange-100 text-orange-700 font-bold text-sm border border-orange-200 hover:bg-orange-200 transition disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSendingCode ? 'Sending...' : codeSent ? 'Sent' : 'Send Code'}
                  </button>
                </div>
              </div>

              {codeSent ? (
                <div>
                  <label htmlFor="register-verification-code" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                    Verification Code
                  </label>
                  <input
                    id="register-verification-code"
                    type="text"
                    name="verificationCode"
                    value={formData.verificationCode}
                    onChange={handleChange}
                    required
                    disabled={isRegistering}
                    className="w-full px-5 lg:px-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 focus:border-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                  />
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-4">
                <div>
                  <label htmlFor="register-password" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                    Password
                  </label>
                  <input
                    id="register-password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    disabled={isSendingCode || isRegistering}
                    className="w-full px-5 lg:px-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                  />
                </div>
                <div>
                  <label htmlFor="register-confirm-password" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                    Confirm Password
                  </label>
                  <input
                    id="register-confirm-password"
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    disabled={isSendingCode || isRegistering}
                    className="w-full px-5 lg:px-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                  />
                </div>
              </div>


              <div className="rounded-3xl border border-orange-100 bg-white/70 p-4">
                <span id="register-account-type-label" className="block text-sm font-bold text-stone-700 mb-3 px-1">
                  Account Type
                </span>
                <div className="grid grid-cols-2 gap-3" role="group" aria-labelledby="register-account-type-label">
                  {[
                    { value: 'user', label: 'Normal User' },
                    { value: 'admin', label: 'Admin' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, role: option.value }))}
                      disabled={isSendingCode || isRegistering}
                      aria-pressed={formData.role === option.value}
                      className={`rounded-2xl border px-4 py-3 text-sm font-extrabold transition ${
                        formData.role === option.value
                          ? 'border-orange-300 bg-orange-50 text-orange-700'
                          : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                {formData.role === 'admin' ? (
                  <div className="mt-4">
                    <label htmlFor="register-admin-setup-code" className="block text-sm font-bold text-stone-700 mb-2 px-1">
                      Admin Setup Code
                    </label>
                    <input
                      id="register-admin-setup-code"
                      type="password"
                      name="adminSetupCode"
                      value={formData.adminSetupCode}
                      onChange={handleChange}
                      required={formData.role === 'admin'}
                      disabled={isSendingCode || isRegistering}
                      placeholder="Enter admin setup code"
                      className="w-full px-5 lg:px-6 py-3.5 lg:py-4 rounded-full bg-white border border-stone-200 focus:ring-2 focus:ring-orange-300 outline-none transition text-sm lg:text-base disabled:opacity-70"
                    />
                    <p className="mt-2 text-xs font-semibold text-stone-500">
                      Admin access requires a valid setup code.
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="pt-4 border-t border-stone-200/70">
                <h3 className="text-base lg:text-lg font-bold text-stone-800 mb-1">
                  Set Your Initial Preferences
                </h3>
                <p className="text-xs text-stone-500 mb-4 lg:mb-5">
                  (You can change these anytime in settings)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-4">
                  <div className="relative" ref={cuisineRef}>
                    <label className="block text-sm font-bold text-stone-700 mb-2 px-1">
                      Favorite Cuisine
                    </label>
                    <div
                      onClick={() => setIsCuisineOpen(!isCuisineOpen)}
                      className={`w-full px-4 lg:px-5 py-3 lg:py-3.5 rounded-full border cursor-pointer flex items-center gap-3 transition-all ${isCuisineOpen ? 'bg-amber-50 border-amber-300 shadow-inner' : 'bg-white border-stone-200 hover:border-amber-200'}`}
                    >
                      <span className="text-xl">{currentCuisine?.icon}</span>
                      <span className="font-semibold text-sm text-stone-800 flex-1">
                        {currentCuisine?.label}
                      </span>
                      <span className={`text-[9px] text-amber-600 transition-transform ${isCuisineOpen ? 'rotate-180' : ''}`}>
                        ▼
                      </span>
                    </div>

                    {isCuisineOpen && (
                      <div className="absolute top-full left-0 mt-2 w-full bg-white border border-stone-100 rounded-2xl shadow-xl p-2 z-50 max-h-52 overflow-y-auto custom-scrollbar animate-in fade-in slide-in-from-top-1 duration-150">
                        {cuisineOptions.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, cuisine: item.id }));
                              setIsCuisineOpen(false);
                            }}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer font-semibold text-sm transition-colors ${formData.cuisine === item.id ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-amber-50 hover:text-amber-700'}`}
                          >
                            <span className="text-xl">{item.icon}</span>
                            {item.label}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative" ref={distanceRef}>
                    <label className="block text-sm font-bold text-stone-700 mb-2 px-1">
                      Max Distance
                    </label>
                    <div
                      onClick={() => setIsDistanceOpen(!isDistanceOpen)}
                      className={`w-full px-4 lg:px-5 py-3 lg:py-3.5 rounded-full border cursor-pointer flex items-center gap-3 transition-all ${isDistanceOpen ? 'bg-teal-50 border-teal-300 shadow-inner' : 'bg-white border-stone-200 hover:border-teal-200'}`}
                    >
                      <span className="text-xl">🏃‍♂️</span>
                      <span className="font-semibold text-sm text-stone-800 flex-1">
                        {currentDistance?.label}
                      </span>
                      <span className={`text-[9px] text-teal-600 transition-transform ${isDistanceOpen ? 'rotate-180' : ''}`}>
                        ▼
                      </span>
                    </div>

                    {isDistanceOpen && (
                      <div className="absolute top-full left-0 mt-2 w-full bg-white border border-stone-100 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                        {distanceOptions.map((item) => (
                          <div
                            key={item.value}
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, distance: item.value }));
                              setIsDistanceOpen(false);
                            }}
                            className={`flex items-center px-4 py-2.5 rounded-xl cursor-pointer font-semibold text-sm transition-colors ${formData.distance === item.value ? 'bg-teal-100 text-teal-900' : 'text-stone-600 hover:bg-teal-50 hover:text-teal-700'}`}
                          >
                            {item.label}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isRegistering || !codeSent}
                className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3.5 lg:py-4 rounded-full font-bold text-base lg:text-lg hover:shadow-lg hover:shadow-orange-500/30 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 mt-6 lg:mt-8 shadow-[0_10px_20px_-5px_rgba(249,115,22,0.3)] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isRegistering ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <p className="text-center text-stone-600 mt-8 text-sm">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-orange-600 font-bold hover:text-orange-700 underline underline-offset-2"
              >
                Sign In here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;