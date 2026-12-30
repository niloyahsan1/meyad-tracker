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
  { id: 'active', label: 'Active', dotClass: 'bg-emerald-600 dark:bg-emerald-500' },
  { id: 'expiring', label: 'Expiring Soon', dotClass: 'bg-amber-500' },
  { id: 'expired', label: 'Expired', dotClass: 'bg-rose-500 dark:bg-neutral-500' },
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
      aria-label="Search and status filter"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      {/* Search */}
      <div className="relative flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          ref={searchInputRef}
          type="text"
          value={filters.query}
          onChange={(e) => onChangeFilters({ query: e.target.value })}
          placeholder="Search product, brand, shop, or serial..."
          aria-label="Search warranties"
          className="h-9 w-full rounded-md border border-neutral-200 bg-white pr-9 pl-9 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-neutral-600"
        />
        {filters.query ? (
          <button
            type="button"
            onClick={() => onChangeFilters({ query: '' })}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-neutral-400 transition-colors hover:text-neutral-700 dark:hover:text-neutral-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-neutral-200 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400 sm:inline-block dark:border-neutral-700 dark:text-neutral-500">
            /
          </kbd>
        )}
      </div>

      {/* Inline Status Tabs */}
      <div
        role="tablist"
        aria-label="Status filter"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-neutral-200 pb-px sm:border-b-0 sm:pb-0 dark:border-neutral-800"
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
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              {tab.dotClass && (
                <span className={`h-1.5 w-1.5 rounded-full ${tab.dotClass}`} />
              )}
              <span>{tab.label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active
                    ? 'text-neutral-300 dark:text-neutral-600'
                    : 'text-neutral-400 dark:text-neutral-500'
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
