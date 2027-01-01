import { AlertTriangle, Cloud, Loader2, Moon, ShieldCheck, Sun } from 'lucide-react';
import { isFirebaseConfigured, missingFirebaseEnvVars } from '../firebase';
import type { ThemeMode } from '../hooks/useTheme';

interface AuthGateProps {
  theme: ThemeMode;
  signingIn: boolean;
  error: string | null;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onDismissError: () => void;
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthGate({
  theme,
  signingIn,
  error,
  onToggleTheme,
  onSignIn,
  onDismissError,
}: AuthGateProps) {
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

          {/* Missing Firebase Config Alert */}
          {!isFirebaseConfigured && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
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

          {/* Auth Error Alert */}
          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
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

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={onSignIn}
            disabled={!isFirebaseConfigured || signingIn}
            className="mt-6 flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-800 shadow-xs transition hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
          >
            {signingIn ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600 dark:text-emerald-400" />
                <span>Signing in…</span>
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>Sign in with Google</span>
              </>
            )}
          </button>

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
          Your warranties are stored privately under your Google account via Firebase.
        </p>
      </div>
    </div>
  );
}
