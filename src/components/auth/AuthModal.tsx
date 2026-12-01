import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Phone, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalTab,
    pendingRedirect,
    closeAuthModal,
    login,
    signup,
    resetPassword,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'signup' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    setTab(authModalTab);
    setErrorMsg('');
    setResetSent(false);
  }, [authModalOpen, authModalTab]);

  if (!authModalOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const role = await login(email, password);
      closeAuthModal();
      showToast('Assalamu Alaikum! Welcome back.', 'success');
      if (role === 'admin' || role === 'staff') {
        navigate('/admin');
      } else if (pendingRedirect) {
        navigate(pendingRedirect);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await signup({ name, email, phone, password });
      closeAuthModal();
      showToast('Account created! Welcome to Potre Maamor.', 'success');
      if (pendingRedirect) {
        navigate(pendingRedirect);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await resetPassword(email);
      setResetSent(true);
      showToast('Password reset link sent to your email.', 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Potre Maamor account authentication"
    >
      <div className="my-8 max-w-md w-full rounded-xl overflow-hidden bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] border border-[#D4A437]/50 shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 bg-[#4A0A12] text-[#FBF4E4] border-b border-[#D4A437]/30 flex items-center justify-between">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#F2C96B]">Potre Maamor</p>
            <h2 className="font-display text-xl text-[#FBF4E4]">
              {tab === 'login' && 'Log In'}
              {tab === 'signup' && 'Create Customer Account'}
              {tab === 'forgot' && 'Reset Password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs: Log in | Sign up */}
        {tab !== 'forgot' && (
          <div className="grid grid-cols-2 border-b border-[#D4A437]/25 bg-[#F5EBD6] dark:bg-[#230408]">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg('');
              }}
              className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                tab === 'login'
                  ? 'border-[#8B0F1F] text-[#8B0F1F] dark:border-[#F2C96B] dark:text-[#F2C96B]'
                  : 'border-transparent text-[#5C3A3F] dark:text-[#F5EBD6]/70'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setErrorMsg('');
              }}
              className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                tab === 'signup'
                  ? 'border-[#8B0F1F] text-[#8B0F1F] dark:border-[#F2C96B] dark:text-[#F2C96B]'
                  : 'border-transparent text-[#5C3A3F] dark:text-[#F5EBD6]/70'
              }`}
            >
              Sign up
            </button>
          </div>
        )}

        <div className="p-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#8B0F1F]/15 border border-[#8B0F1F]/50 text-xs text-[#8B0F1F] dark:text-[#F2C96B] space-y-1.5"
            >
              <p className="font-medium">{errorMsg}</p>
              {tab === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setErrorMsg('');
                  }}
                  className="underline font-semibold cursor-pointer"
                >
                  Create an account
                </button>
              )}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="auth-login-email">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                  <input
                    id="auth-login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="auth-login-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                  <input
                    id="auth-login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTab('forgot');
                    setErrorMsg('');
                  }}
                  className="text-[#8B0F1F] dark:text-[#F2C96B] hover:underline font-medium cursor-pointer"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setErrorMsg('');
                  }}
                  className="text-[#5C3A3F] dark:text-[#F5EBD6]/80 hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Log in'}
              </button>
            </form>
          )}

          {tab === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="auth-signup-name">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                  <input
                    id="auth-signup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Amina Alonto"
                    className="w-full pl-9 pr-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="auth-signup-email">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                  <input
                    id="auth-signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="amina@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="auth-signup-phone">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                  <input
                    id="auth-signup-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+63 917 000 0000"
                    className="w-full pl-9 pr-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="auth-signup-pass">
                    Password
                  </label>
                  <input
                    id="auth-signup-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 chars"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="auth-signup-confirm">
                    Confirm
                  </label>
                  <input
                    id="auth-signup-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] transition-colors cursor-pointer"
              >
                {submitting ? 'Creating account...' : 'Sign up'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              {resetSent ? (
                <div className="p-4 rounded-lg bg-[#1E7F74]/15 border border-[#1E7F74] text-xs space-y-2">
                  <p className="font-semibold text-[#1E7F74] dark:text-[#F2C96B]">
                    Reset link sent!
                  </p>
                  <p>Check your inbox at {email} for instructions to reset your password.</p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/80">
                    Enter your registered email address and we will send a password reset link.
                  </p>
                  <div>
                    <label className="block text-xs font-medium mb-1" htmlFor="auth-reset-email">
                      Email Address
                    </label>
                    <input
                      id="auth-reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] font-semibold text-sm border border-[#D4A437] cursor-pointer"
                  >
                    {submitting ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg('');
                }}
                className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
              >
                Back to Log in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
