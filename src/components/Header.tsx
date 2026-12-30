import { Moon, Plus, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddNew: () => void;
  onLogoClick: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  onAddNew,
  onLogoClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={onLogoClick}
          aria-label="Meyad home"
          className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg text-left transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
        >
          <img
            src="./logo.svg"
            alt="Meyad"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-xl dark:invert"
          />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
              Meyad
            </h1>
            <p className="hidden truncate text-[11px] font-medium text-zinc-500 sm:block dark:text-zinc-400">
              Warranty Tracker
            </p>
          </div>
        </button>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.98] sm:px-3.5 sm:text-sm"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span className="hidden sm:inline">Add Warranty</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
}
