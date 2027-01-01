import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { isFirebaseConfigured, missingFirebaseEnvVars } from '../firebase';
import type { ThemeMode } from '../hooks/useTheme';

type AuthMode = 'signin' | 'signup';

interface AuthGateProps {
  theme: ThemeMode;
  submitting: boolean;
  resettingPassword: boolean;
  error: string | null;
  onToggleTheme: () => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<boolean>;
  onDismissError: () => void;
}

export function AuthGate({
  theme,
  submitting,
  resettingPassword,
  error,
  onToggleTheme,
  onSignIn,
  onSignUp,
  onResetPassword,
  onDismissError,
}: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);

  const isBusy = submitting || resettingPassword;
  const isDisabled = !isFirebaseConfigured || isBusy;

  const handleModeChange = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setResetSentEmail(null);
    onDismissError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;

    setResetSentEmail(null);
    if (mode === 'signin') {
      await onSignIn(email, password);
    } else {
      await onSignUp(email, password);
    }
  };

  const handleForgotPassword = async () => {
    if (isDisabled) return;
    setResetSentEmail(null);
    const trimmed = email.trim();
    const sent = await onResetPassword(trimmed);
    if (sent) {
      setResetSentEmail(trimmed);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-10 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Subtle Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      >
        {theme === 'dark' ? (
          <Sun className="h-4 w-4 text-amber-400" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </button>

      <div className="w-full max-w-sm animate-modal-in">
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-sm sm:p-7 dark:border-zinc-800/90 dark:bg-zinc-900">
          {/* Brand */}
          <div className="flex flex-col items-center text-center">
            <img
              src="./logo.svg"
              alt="Meyad"
              width={48}
              height={48}
              className="h-12 w-12 rounded-2xl dark:invert"
            />
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Meyad
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              Track every product warranty in one place — synced in real time across all your devices.
            </p>
          </div>

          {/* Segmented Mode Toggle */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-950/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => handleModeChange('signin')}
              className={`h-9 rounded-lg text-xs font-semibold transition ${
                mode === 'signin'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => handleModeChange('signup')}
              className={`h-9 rounded-lg text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Missing Firebase Config Alert */}
          {!isFirebaseConfigured && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-semibold">Firebase configuration required</p>
                  <p className="leading-relaxed text-amber-800 dark:text-amber-300/90">
                    Copy <code className="font-mono">.env.example</code> to{' '}
                    <code className="font-mono">.env</code> and set the missing variables:
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 font-mono text-[11px]">
                    {missingFirebaseEnvVars.map((envKey) => (
                      <li key={envKey}>{envKey}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Password Reset Confirmation */}
          {resetSentEmail && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="leading-relaxed">
                Password reset link sent to{' '}
                <strong className="font-semibold">{resetSentEmail}</strong>. Check your inbox (and spam folder).
              </span>
            </div>
          )}

          {/* Auth Error Alert */}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <span className="leading-relaxed">{error}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="shrink-0 font-semibold text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-200"
                aria-label="Dismiss error"
              >
                ×
              </button>
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isDisabled}
                placeholder="you@example.com"
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500 dark:focus:bg-zinc-950"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={isDisabled}
                    className="cursor-pointer text-[11px] font-medium text-emerald-600 transition hover:text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    {resettingPassword ? 'Sending…' : 'Forgot password?'}
                  </button>
                )}
              </div>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isDisabled}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 pr-10 pl-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500 dark:focus:bg-zinc-950"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {mode === 'signup' && (
                <p className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                  At least 6 characters
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isDisabled}
              className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === 'signin' ? 'Signing in…' : 'Creating account…'}
                  </span>
                </>
              ) : (
                <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
              )}
            </button>
          </form>

          {/* Subtle Benefits */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-zinc-100 pt-5 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <div className="flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Real-time cloud sync</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Private to your account</span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
          Your warranties are stored privately under your account via Firebase.
        </p>
      </div>
    </div>
  );
}
