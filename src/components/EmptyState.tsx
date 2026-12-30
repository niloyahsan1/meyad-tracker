interface EmptyStateProps {
  mode: 'empty-db' | 'empty-filter';
  onAddNew: () => void;
  onLoadSamples: () => void;
  onClearFilters: () => void;
}

export function EmptyState({
  mode,
  onAddNew,
  onLoadSamples,
  onClearFilters,
}: EmptyStateProps) {
  if (mode === 'empty-filter') {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-6 py-14 text-center dark:border-neutral-800 dark:bg-neutral-900/60">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          No matching warranties
        </h3>
        <p className="mt-1 max-w-sm text-xs text-neutral-500 dark:text-neutral-400">
          Try a different search term or status filter.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 inline-flex h-8 items-center rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-6 py-16 text-center dark:border-neutral-800 dark:bg-neutral-900/60">
      <h2 className="text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
        No warranties yet
      </h2>
      <p className="mt-1.5 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
        Track purchase dates, serial numbers, and expiry alerts locally in your
        browser.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 items-center rounded-md bg-neutral-900 px-4 text-xs font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
        >
          Add Warranty
        </button>
        <button
          type="button"
          onClick={onLoadSamples}
          className="inline-flex h-9 items-center rounded-md border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Load 3 sample items
        </button>
      </div>
    </div>
  );
}
