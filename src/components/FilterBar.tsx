import { Search, X } from 'lucide-react';
import type { FilterState, StatusFilter } from '../types/warranty';

interface FilterBarProps {
  filters: FilterState;
  counts: {
    total: number;
    healthyCount: number;
    expiringCount: number;
    expiredCount: number;
  };
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeFilters: (patch: Partial<FilterState>) => void;
}

const STATUS_TABS: {
  id: StatusFilter;
  label: string;
  dotClass?: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active', dotClass: 'bg-emerald-500' },
  { id: 'expiring', label: 'Expiring Soon', dotClass: 'bg-amber-500' },
  { id: 'expired', label: 'Expired', dotClass: 'bg-rose-500 dark:bg-zinc-500' },
];

export function FilterBar({
  filters,
  counts,
  searchInputRef,
  onChangeFilters,
}: FilterBarProps) {
  const getTabCount = (id: StatusFilter) => {
    if (id === 'all') return counts.total;
    if (id === 'active') return counts.healthyCount;
    if (id === 'expiring') return counts.expiringCount;
    return counts.expiredCount;
  };

  return (
    <section
      aria-label="Filter and search warranties"
      className="flex flex-col gap-3 rounded-2xl border border-zinc-200/90 bg-white p-3.5 sm:p-4 lg:flex-row lg:items-center dark:border-zinc-800/90 dark:bg-zinc-900"
    >
      {/* Search */}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          ref={searchInputRef}
          type="text"
          value={filters.query}
          onChange={(e) => onChangeFilters({ query: e.target.value })}
          placeholder="Search by product, brand, shop, or serial/IMEI..."
          aria-label="Search warranties"
          className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 pr-16 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500 dark:focus:bg-zinc-950"
        />
        {filters.query ? (
          <button
            type="button"
            onClick={() => onChangeFilters({ query: '' })}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-400 sm:inline-block dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-500">
            /
          </kbd>
        )}
      </div>

      {/* Status Tabs */}
      <div
        role="tablist"
        aria-label="Status filter"
        className="flex shrink-0 flex-wrap items-center gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-950/80"
      >
        {STATUS_TABS.map((tab) => {
          const active = filters.status === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChangeFilters({ status: tab.id })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3 ${
                active
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {tab.dotClass && (
                <span className={`h-1.5 w-1.5 rounded-full ${tab.dotClass}`} />
              )}
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums ${
                  active
                    ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {getTabCount(tab.id)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
