import { AlertTriangle, Package, ShieldCheck, ShieldOff } from 'lucide-react';
import type { StatusFilter } from '../types/warranty';

interface DashboardSummaryProps {
  activeCount: number;
  healthyCount: number;
  expiringCount: number;
  expiredCount: number;
  totalCount: number;
  currentStatus: StatusFilter;
  onSelectStatus: (status: StatusFilter) => void;
}

export function DashboardSummary({
  activeCount,
  healthyCount,
  expiringCount,
  expiredCount,
  totalCount,
  currentStatus,
  onSelectStatus,
}: DashboardSummaryProps) {
  const hasExpiring = expiringCount > 0;

  return (
    <section
      aria-label="Warranty Summary"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {/* Active Warranties */}
      <button
        type="button"
        onClick={() => onSelectStatus(currentStatus === 'active' ? 'all' : 'active')}
        className={`group rounded-2xl border p-4 text-left transition ${
          currentStatus === 'active'
            ? 'border-emerald-500/70 bg-emerald-50/70 ring-1 ring-emerald-500/30 dark:border-emerald-500/60 dark:bg-emerald-950/30'
            : 'border-zinc-200/90 bg-white hover:border-emerald-300 dark:border-zinc-800/90 dark:bg-zinc-900 dark:hover:border-emerald-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Active Warranties
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2.5 text-2xl font-bold tracking-tight text-zinc-900 tabular-nums sm:text-3xl dark:text-zinc-50">
          {activeCount}
        </div>
        <p className="mt-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
          {healthyCount} healthy · {expiringCount} expiring soon
        </p>
      </button>

      {/* Expiring Soon */}
      <button
        type="button"
        onClick={() =>
          onSelectStatus(currentStatus === 'expiring' ? 'all' : 'expiring')
        }
        className={`group rounded-2xl border p-4 text-left transition ${
          currentStatus === 'expiring'
            ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500/40 dark:border-amber-500/70 dark:bg-amber-950/40'
            : hasExpiring
              ? 'border-amber-300/90 bg-amber-50/50 hover:border-amber-400 dark:border-amber-800/80 dark:bg-amber-950/20 dark:hover:border-amber-600'
              : 'border-zinc-200/90 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-zinc-900 dark:hover:border-zinc-700'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs font-medium ${
              hasExpiring
                ? 'text-amber-800 dark:text-amber-300'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            Expiring Soon
          </span>
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              hasExpiring
                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'
                : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </span>
        </div>
        <div
          className={`mt-2.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${
            hasExpiring
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-zinc-900 dark:text-zinc-50'
          }`}
        >
          {expiringCount}
        </div>
        <p className="mt-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
          Within ≤ 60 days
        </p>
      </button>

      {/* Expired */}
      <button
        type="button"
        onClick={() =>
          onSelectStatus(currentStatus === 'expired' ? 'all' : 'expired')
        }
        className={`group rounded-2xl border p-4 text-left transition ${
          currentStatus === 'expired'
            ? 'border-rose-400 bg-rose-50/60 ring-1 ring-rose-400/30 dark:border-rose-700 dark:bg-rose-950/30'
            : 'border-zinc-200/90 bg-white hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-zinc-900 dark:hover:border-zinc-700'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Expired
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            <ShieldOff className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2.5 text-2xl font-bold tracking-tight text-zinc-700 tabular-nums sm:text-3xl dark:text-zinc-300">
          {expiredCount}
        </div>
        <p className="mt-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
          Past claim window
        </p>
      </button>

      {/* Total Product */}
      <button
        type="button"
        onClick={() => onSelectStatus('all')}
        className={`group rounded-2xl border p-4 text-left transition ${
          currentStatus === 'all'
            ? 'border-sky-400/70 bg-sky-50/50 ring-1 ring-sky-400/30 dark:border-sky-500/50 dark:bg-sky-950/25'
            : 'border-zinc-200/90 bg-white hover:border-sky-300 dark:border-zinc-800/90 dark:bg-zinc-900 dark:hover:border-sky-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Total Product
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-400">
            <Package className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2.5 truncate text-2xl font-bold tracking-tight text-zinc-900 tabular-nums sm:text-3xl dark:text-zinc-50">
          {totalCount}
        </div>
        <p className="mt-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
          All logged items
        </p>
      </button>
    </section>
  );
}
