import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  LogOut,
  Moon,
  Plus,
  Sun,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  user: User;
  hasItems: boolean;
  onToggleTheme: () => void;
  onAddNew: () => void;
  onLogoClick: () => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
  onSignOut: () => void;
}

function getUserInitials(user: User): string {
  const source = user.displayName?.trim() || user.email?.trim() || 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Header({
  theme,
  user,
  hasItems,
  onToggleTheme,
  onAddNew,
  onLogoClick,
  onExportBackup,
  onImportBackupFile,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayName = user.displayName?.trim() || user.email?.split('@')[0] || 'Account';
  const firstName = displayName.split(/\s+/)[0] || displayName;
  const initials = getUserInitials(user);

  useEffect(() => {
    setAvatarError(false);
  }, [user.photoURL]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleTriggerImport = () => {
    setMenuOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onImportBackupFile(file);
    }
  };

  const handleExportClick = () => {
    setMenuOpen(false);
    onExportBackup();
  };

  const handleSignOutClick = () => {
    setMenuOpen(false);
    onSignOut();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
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
            <h1 className="truncate text-lg leading-tight font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Meyad
            </h1>
            <p className="hidden truncate text-[11px] font-medium text-zinc-500 sm:block dark:text-zinc-400">
              Warranty Tracker
            </p>
          </div>
        </button>

        {/* Hidden JSON Import File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Desktop Backup Buttons */}
          <button
            type="button"
            onClick={handleExportClick}
            disabled={!hasItems}
            title={hasItems ? 'Export JSON backup' : 'No warranties to export'}
            aria-label="Export JSON backup"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-45 md:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerImport}
            title="Import JSON backup"
            aria-label="Import JSON backup"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 md:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Import</span>
          </button>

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

          {/* Divider */}
          <span
            aria-hidden="true"
            className="mx-0.5 hidden h-5 w-px bg-zinc-200 sm:inline-block dark:bg-zinc-800"
          />

          {/* User Profile Menu */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={`Account menu for ${displayName}`}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 sm:pr-2.5 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {user.photoURL && !avatarError ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {initials}
                </span>
              )}
              <span className="hidden max-w-[110px] truncate sm:inline">
                {firstName}
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-zinc-400 sm:inline" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg animate-fade-in dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="border-b border-zinc-100 px-3.5 py-3 dark:border-zinc-800">
                  <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {displayName}
                  </p>
                  {user.email && (
                    <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                      {user.email}
                    </p>
                  )}
                </div>

                <div className="p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportClick}
                    disabled={!hasItems}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-45 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Download className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Export JSON Backup</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleTriggerImport}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Upload className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Import JSON Backup</span>
                  </button>

                  <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOutClick}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Direct Sign Out button on larger screens */}
          <button
            type="button"
            onClick={handleSignOutClick}
            title="Sign out"
            aria-label="Sign out"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
