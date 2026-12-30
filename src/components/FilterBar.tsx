import { useState } from 'react';
import { ArrowUpDown, Plus, Search, Tag, UserPlus, X } from 'lucide-react';
import {
  DEFAULT_OWNERS,
  WARRANTY_CATEGORIES,
  type FilterState,
  type SortOption,
  type StatusFilter,
  type WarrantyCategory,
} from '../types/warranty';

interface FilterBarProps {
  filters: FilterState;
  sortBy: SortOption;
  owners: string[];
  counts: {
    total: number;
    healthyCount: number;
    expiringCount: number;
    expiredCount: number;
  };
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeFilters: (patch: Partial<FilterState>) => void;
  onChangeSort: (sort: SortOption) => void;
  onAddOwner: (name: string) => void;
  onRemoveOwner: (name: string) => void;
}

const DEFAULT_OWNER_SET = new Set<string>(DEFAULT_OWNERS);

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
  sortBy,
  owners,
  counts,
  searchInputRef,
  onChangeFilters,
  onChangeSort,
  onAddOwner,
  onRemoveOwner,
}: FilterBarProps) {
  const [addingOwner, setAddingOwner] = useState(false);
  const [newOwnerName, setNewOwnerName] = useState('');

  const handleSubmitOwner = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newOwnerName.trim();
    if (!trimmed) return;
    onAddOwner(trimmed);
    onChangeFilters({ owner: trimmed });
    setNewOwnerName('');
    setAddingOwner(false);
  };

  const getTabCount = (id: StatusFilter) => {
    if (id === 'all') return counts.total;
    if (id === 'active') return counts.healthyCount;
    if (id === 'expiring') return counts.expiringCount;
    return counts.expiredCount;
  };

  return (
    <section
      aria-label="Filter and search warranties"
      className="space-y-3 rounded-2xl border border-zinc-200/90 bg-white p-3.5 sm:p-4 dark:border-zinc-800/90 dark:bg-zinc-900"
    >
      {/* Top Row: Search + Category + Sort */}
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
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

        <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0">
          {/* Category Filter */}
          <div className="relative">
            <Tag className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <select
              value={filters.category}
              onChange={(e) =>
                onChangeFilters({
                  category: e.target.value as 'All' | WarrantyCategory,
                })
              }
              aria-label="Filter by category"
              className="h-10 w-full appearance-none rounded-xl border border-zinc-200 bg-zinc-50/70 pr-7 pl-8 text-xs font-medium text-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-sm md:w-44 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200"
            >
              <option value="All">All Categories</option>
              {WARRANTY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Select */}
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <select
              value={sortBy}
              onChange={(e) => onChangeSort(e.target.value as SortOption)}
              aria-label="Sort warranties"
              className="h-10 w-full appearance-none rounded-xl border border-zinc-200 bg-zinc-50/70 pr-7 pl-8 text-xs font-medium text-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-sm md:w-44 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200"
            >
              <option value="expiring_soonest">Expiring Soonest</option>
              <option value="newest_purchase">Newest Purchase</option>
              <option value="highest_price">Highest Price</option>
              <option value="alphabetical">Alphabetical</option>
            </select>
          </div>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/70">
        <div
          role="tablist"
          aria-label="Status filter"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-950/80"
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

        {/* Owner Chips */}
        <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5">
          {['All', ...owners].map((owner) => {
            const selected = filters.owner === owner;
            const isCustom =
              owner !== 'All' && !DEFAULT_OWNER_SET.has(owner);

            return (
              <div
                key={owner}
                className={`inline-flex shrink-0 items-center rounded-full border text-xs font-medium transition ${
                  selected
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChangeFilters({ owner })}
                  className={`py-1 ${isCustom ? 'pr-1 pl-2.5' : 'px-2.5'}`}
                >
                  {owner}
                </button>
                {isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selected) onChangeFilters({ owner: 'All' });
                      onRemoveOwner(owner);
                    }}
                    title={`Remove member "${owner}"`}
                    aria-label={`Remove member ${owner}`}
                    className={`mr-1 rounded-full p-0.5 transition ${
                      selected
                        ? 'hover:bg-white/20'
                        : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

          {addingOwner ? (
            <form
              onSubmit={handleSubmitOwner}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/60 bg-emerald-50/40 px-2 py-0.5 dark:bg-emerald-950/30"
            >
              <input
                type="text"
                autoFocus
                value={newOwnerName}
                onChange={(e) => setNewOwnerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setAddingOwner(false);
                    setNewOwnerName('');
                  }
                }}
                placeholder="Name (e.g. Mom)"
                className="w-28 bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
                maxLength={24}
              />
              <button
                type="submit"
                aria-label="Save member"
                className="rounded-full bg-emerald-600 p-0.5 text-white hover:bg-emerald-700"
              >
                <Plus className="h-3 w-3" />
              </button>
              <button
                type="button"
                aria-label="Cancel adding member"
                onClick={() => {
                  setAddingOwner(false);
                  setNewOwnerName('');
                }}
                className="rounded-full p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-3 w-3" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingOwner(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-500 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
            >
              <UserPlus className="h-3 w-3" />
              <span>Member</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
