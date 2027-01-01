import { Loader2, Plus, RotateCcw, SearchX, ShieldCheck, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  mode: 'empty-db' | 'empty-filter';
  loadingSamples?: boolean;
  onAddNew: () => void;
  onLoadSamples: () => void;
  onClearFilters: () => void;
}

export function EmptyState({
  mode,
  loadingSamples = false,
  onAddNew,
  onLoadSamples,
  onClearFilters,
}: EmptyStateProps) {
  if (mode === 'empty-filter') {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
          <SearchX className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
          No warranties match your filter
        </h3>
        <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
          Try adjusting your search query, owner chip, category, or status tab.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Clear Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
        <ShieldCheck className="h-7 w-7" strokeWidth={2.2} />
      </div>
      <h2 className="mt-4 text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Track every warranty in one place
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
        Log gadgets, home appliances, and family purchases in seconds. Everything
        stays privately synced across all your devices.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span>Add Your First Warranty</span>
        </button>
        <button
          type="button"
          onClick={onLoadSamples}
          disabled={loadingSamples}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 text-sm font-medium text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
        >
          {loadingSamples ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>{loadingSamples ? 'Loading Samples…' : 'Load 3 Sample Items'}</span>
        </button>
      </div>
    </div>
  );
}
