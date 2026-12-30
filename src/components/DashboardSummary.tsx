import type { StatusFilter } from '../types/warranty';
import { formatBDT } from '../utils/format';

interface DashboardSummaryProps {
  activeCount: number;
  healthyCount: number;
  expiringCount: number;
  expiredCount: number;
  totalActiveValue: number;
  currentStatus: StatusFilter;
  onSelectStatus: (status: StatusFilter) => void;
}

export function DashboardSummary({
  activeCount,
  healthyCount,
  expiringCount,
  expiredCount,
  totalActiveValue,
  currentStatus,
  onSelectStatus,
}: DashboardSummaryProps) {
  const hasExpiring = expiringCount > 0;

  return (
    <section
      aria-label="Warranty Summary"
      className="grid grid-cols-2 overflow-hidden rounded-lg border border-neutral-200 bg-white lg:grid-cols-4 dark:border-neutral-800 dark:bg-neutral-900"
    >
      {/* Active */}
      <button
        type="button"
        onClick={() => onSelectStatus(currentStatus === 'active' ? 'all' : 'active')}
        className={`border-b border-r border-neutral-200 p-4 text-left transition-colors lg:border-b-0 dark:border-neutral-800 ${
          currentStatus === 'active'
            ? 'bg-neutral-100/80 dark:bg-neutral-800/70'
            : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-500" />
          <span>Active</span>
        </div>
        <div className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900 tabular-nums dark:text-neutral-50">
          {activeCount}
        </div>
        <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
          {healthyCount} healthy · {expiringCount} soon
        </p>
      </button>

      {/* Expiring Soon */}
      <button
        type="button"
        onClick={() =>
          onSelectStatus(currentStatus === 'expiring' ? 'all' : 'expiring')
        }
        className={`border-b border-neutral-200 p-4 text-left transition-colors lg:border-r lg:border-b-0 dark:border-neutral-800 ${
          currentStatus === 'expiring'
            ? 'bg-amber-50/70 dark:bg-amber-950/30'
            : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              hasExpiring
                ? 'bg-amber-500'
                : 'bg-neutral-300 dark:bg-neutral-600'
            }`}
          />
          <span>Expiring Soon</span>
        </div>
        <div
          className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${
            hasExpiring
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-neutral-900 dark:text-neutral-50'
          }`}
        >
          {expiringCount}
        </div>
        <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
          Within 60 days
        </p>
      </button>

      {/* Expired */}
      <button
        type="button"
        onClick={() =>
          onSelectStatus(currentStatus === 'expired' ? 'all' : 'expired')
        }
        className={`border-r border-neutral-200 p-4 text-left transition-colors dark:border-neutral-800 ${
          currentStatus === 'expired'
            ? 'bg-neutral-100/80 dark:bg-neutral-800/70'
            : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 dark:bg-neutral-500" />
          <span>Expired</span>
        </div>
        <div className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-700 tabular-nums dark:text-neutral-300">
          {expiredCount}
        </div>
        <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
          Past claim window
        </p>
      </button>

      {/* Value Covered */}
      <div className="p-4">
        <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Value Covered
        </div>
        <div className="mt-1.5 truncate text-2xl font-semibold tracking-tight text-neutral-900 tabular-nums dark:text-neutral-50">
          {formatBDT(totalActiveValue)}
        </div>
        <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
          Active items (BDT)
        </p>
      </div>
    </section>
  );
}
