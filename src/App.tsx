import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardSummary } from './components/DashboardSummary';
import { EmptyState } from './components/EmptyState';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { WarrantyCard } from './components/WarrantyCard';
import { WarrantyDetailPage } from './components/WarrantyDetailPage';
import { WarrantyFormModal } from './components/WarrantyFormModal';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useWarranties } from './hooks/useWarranties';
import type {
  FilterState,
  WarrantyFormValues,
  WarrantyItem,
} from './types/warranty';
import { getTodayDateString } from './utils/dates';
import {
  computeDashboardCounts,
  filterWarranties,
  sortWarranties,
} from './utils/filterSort';
import { buildItemSummary } from './utils/format';

const INITIAL_FILTERS: FilterState = {
  owner: 'All',
  category: 'All',
  status: 'all',
  query: '',
};

const ITEM_HASH_PREFIX = '#/item/';

function getItemIdFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash.startsWith(ITEM_HASH_PREFIX)) return null;
  const raw = hash.slice(ITEM_HASH_PREFIX.length);
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { toasts, showToast, dismissToast } = useToast();
  const {
    items,
    allOwners,
    hasSampleItems,
    addItem,
    updateItem,
    deleteItem,
    addServiceLog,
    deleteServiceLog,
    addCustomOwner,
    loadSamples,
    clearSamples,
  } = useWarranties();

  const [todayStr] = useState(() => getTodayDateString());
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WarrantyItem | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(() =>
    getItemIdFromHash()
  );
  const [deleteTarget, setDeleteTarget] = useState<WarrantyItem | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  // Sync browser Back/Forward navigation with selected product page
  useEffect(() => {
    const handleHashChange = () => {
      setSelectedItemId(getItemIdFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleOpenItem = useCallback((item: WarrantyItem) => {
    setSelectedItemId(item.id);
    const targetHash = `${ITEM_HASH_PREFIX}${encodeURIComponent(item.id)}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0 });
  }, []);

  const handleBackToList = useCallback(() => {
    setSelectedItemId(null);
    if (window.location.hash.startsWith(ITEM_HASH_PREFIX)) {
      window.history.pushState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    window.scrollTo({ top: 0 });
  }, []);

  const counts = useMemo(
    () => computeDashboardCounts(items, todayStr),
    [items, todayStr]
  );

  const visibleItems = useMemo(() => {
    const filtered = filterWarranties(items, filters, todayStr);
    return sortWarranties(filtered, 'expiring_soonest', todayStr);
  }, [items, filters, todayStr]);

  const handleChangeFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleLogoClick = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    handleBackToList();
    setFormOpen(false);
    setEditingItem(null);
  }, [handleBackToList]);

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${label} copied to clipboard`);
      } catch {
        // Fallback for non-HTTPS or restricted contexts
        try {
          const area = document.createElement('textarea');
          area.value = text;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          document.body.removeChild(area);
          showToast(`${label} copied to clipboard`);
        } catch {
          showToast(`Unable to copy ${label.toLowerCase()}`, 'error');
        }
      }
    },
    [showToast]
  );

  const handleOpenAdd = useCallback(() => {
    setEditingItem(null);
    setFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback((item: WarrantyItem) => {
    setEditingItem(item);
    setFormOpen(true);
  }, []);

  const handleSaveForm = useCallback(
    (values: WarrantyFormValues, existingId?: string) => {
      if (existingId) {
        updateItem(existingId, values);
        showToast(`Updated "${values.name}"`);
      } else {
        addItem(values);
        showToast(`Added "${values.name}"`);
      }
      setFormOpen(false);
      setEditingItem(null);
    },
    [addItem, updateItem, showToast]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    deleteItem(deleteTarget.id);
    if (selectedItemId === deleteTarget.id) {
      handleBackToList();
    }
    showToast(`Deleted "${deleteTarget.name}"`, 'info');
    setDeleteTarget(null);
  }, [deleteTarget, deleteItem, selectedItemId, handleBackToList, showToast]);

  const handleLoadSamples = useCallback(() => {
    loadSamples();
    setFilters(INITIAL_FILTERS);
    showToast('Loaded 3 sample warranties');
  }, [loadSamples, showToast]);

  const handleClearSamples = useCallback(() => {
    clearSamples();
    if (selectedItem?.isSample) handleBackToList();
    showToast('Sample items removed', 'info');
  }, [clearSamples, selectedItem, handleBackToList, showToast]);

  const handleAddOwner = useCallback(
    (name: string) => {
      const added = addCustomOwner(name);
      if (added) {
        showToast(`Added family member "${added}"`, 'info');
      }
    },
    [addCustomOwner, showToast]
  );

  // Keyboard shortcuts: Escape closes overlays or navigates back, `/` focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (deleteTarget) {
          setDeleteTarget(null);
        } else if (formOpen) {
          setFormOpen(false);
          setEditingItem(null);
        } else if (selectedItemId && !isTyping) {
          handleBackToList();
        }
        return;
      }

      if (e.key === '/' && !formOpen && !selectedItemId && !deleteTarget && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formOpen, selectedItemId, deleteTarget, handleBackToList]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddNew={handleOpenAdd}
        onLogoClick={handleLogoClick}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {selectedItem ? (
          <WarrantyDetailPage
            item={selectedItem}
            todayStr={todayStr}
            onBack={handleBackToList}
            onEdit={handleOpenEdit}
            onDelete={(target) => setDeleteTarget(target)}
            onCopySerial={(serial) => copyText(serial, 'Serial number')}
            onCopySummary={(target) =>
              copyText(buildItemSummary(target, todayStr), 'Warranty summary')
            }
            onAddServiceLog={(itemId, entry) => {
              addServiceLog(itemId, entry);
              showToast('Service log added');
            }}
            onDeleteServiceLog={(itemId, logId) => {
              deleteServiceLog(itemId, logId);
              showToast('Service log removed', 'info');
            }}
          />
        ) : (
          <>
            {/* Sample Items Banner */}
            {hasSampleItems && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    You&apos;re viewing sample warranties so you can explore the layout.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClearSamples}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/80 bg-white px-2.5 py-1 font-medium text-emerald-800 transition hover:bg-emerald-100/70 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear Sample Items</span>
                </button>
              </div>
            )}

            {/* Dashboard Summary Bar */}
            <DashboardSummary
              activeCount={counts.activeCount}
              healthyCount={counts.healthyCount}
              expiringCount={counts.expiringCount}
              expiredCount={counts.expiredCount}
              totalCount={counts.total}
              currentStatus={filters.status}
              onSelectStatus={(status) => handleChangeFilters({ status })}
            />

            {/* Search & Status Tabs */}
            {items.length > 0 && (
              <FilterBar
                filters={filters}
                counts={counts}
                searchInputRef={searchInputRef}
                onChangeFilters={handleChangeFilters}
              />
            )}

            {/* List / Empty States */}
            {items.length === 0 ? (
              <EmptyState
                mode="empty-db"
                onAddNew={handleOpenAdd}
                onLoadSamples={handleLoadSamples}
                onClearFilters={handleClearFilters}
              />
            ) : visibleItems.length === 0 ? (
              <EmptyState
                mode="empty-filter"
                onAddNew={handleOpenAdd}
                onLoadSamples={handleLoadSamples}
                onClearFilters={handleClearFilters}
              />
            ) : (
              <section aria-label="Warranty items">
                <div className="mb-3 flex items-center justify-between px-0.5">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Showing{' '}
                    <span className="font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                      {visibleItems.length}
                    </span>{' '}
                    of{' '}
                    <span className="tabular-nums">{items.length}</span>{' '}
                    {items.length === 1 ? 'warranty' : 'warranties'}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                  {visibleItems.map((item) => (
                    <WarrantyCard
                      key={item.id}
                      item={item}
                      todayStr={todayStr}
                      onOpen={handleOpenItem}
                      onCopySerial={(serial) => copyText(serial, 'Serial number')}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-zinc-200/70 py-4 text-center text-[11px] text-zinc-400 dark:border-zinc-800/70 dark:text-zinc-500">
        Meyad · Stored locally in your browser via <code className="font-mono">localStorage</code>
      </footer>

      {/* Add / Edit Modal */}
      {formOpen && (
        <WarrantyFormModal
          editingItem={editingItem}
          owners={allOwners}
          onSave={handleSaveForm}
          onAddOwner={handleAddOwner}
          onClose={() => {
            setFormOpen(false);
            setEditingItem(null);
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <ConfirmDialog
          title={`Delete "${deleteTarget.name}"?`}
          description="This warranty record and its service logs will be permanently removed from your browser storage."
          confirmLabel="Delete Warranty"
          tone="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
