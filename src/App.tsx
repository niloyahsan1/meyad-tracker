import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardSummary } from './components/DashboardSummary';
import { EmptyState } from './components/EmptyState';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { LoadingScreen } from './components/LoadingScreen';
import { ToastContainer } from './components/ToastContainer';
import { WarrantyCard } from './components/WarrantyCard';
import { WarrantyDetailPage } from './components/WarrantyDetailPage';
import { WarrantyFormModal } from './components/WarrantyFormModal';
import { useAuth } from './hooks/useAuth';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useWarranties } from './hooks/useWarranties';
import type {
  FilterState,
  ServiceLogEntry,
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
import { downloadBackupJson, parseAndValidateBackup } from './utils/storage';

const INITIAL_FILTERS: FilterState = {
  owner: 'All',
  category: 'All',
  status: 'all',
  query: '',
};

const ITEM_HASH_PREFIX = '#/item/';

interface PendingImportBackup {
  fileName: string;
  items: WarrantyItem[];
  customOwners: string[];
}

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

function DashboardLoadingSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in" aria-busy="true" aria-label="Loading warranties">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[112px] animate-pulse rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800/80 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-zinc-200/80 dark:bg-zinc-800" />
              <div className="h-7 w-7 rounded-lg bg-zinc-200/80 dark:bg-zinc-800" />
            </div>
            <div className="mt-3.5 h-7 w-12 rounded bg-zinc-200/80 dark:bg-zinc-800" />
            <div className="mt-2 h-2.5 w-28 rounded bg-zinc-100 dark:bg-zinc-800/70" />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 py-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
        <span>Syncing your warranties…</span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-[208px] animate-pulse rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800/80 dark:bg-zinc-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <div className="h-4 w-36 rounded bg-zinc-200/80 dark:bg-zinc-800" />
                <div className="h-3 w-24 rounded bg-zinc-100 dark:bg-zinc-800/70" />
              </div>
              <div className="h-5 w-16 rounded-full bg-zinc-200/80 dark:bg-zinc-800" />
            </div>
            <div className="mt-4 flex gap-1.5">
              <div className="h-5 w-14 rounded-md bg-zinc-100 dark:bg-zinc-800/70" />
              <div className="h-5 w-20 rounded-md bg-zinc-100 dark:bg-zinc-800/70" />
            </div>
            <div className="mt-5 h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800/70" />
            <div className="mt-6 flex justify-between">
              <div className="h-3 w-24 rounded bg-zinc-100 dark:bg-zinc-800/70" />
              <div className="h-3 w-16 rounded bg-zinc-200/80 dark:bg-zinc-800" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { toasts, showToast, dismissToast } = useToast();
  const {
    user,
    loading: authLoading,
    signingIn,
    error: authError,
    signInWithGoogle,
    signOutUser,
    clearError: clearAuthError,
  } = useAuth();

  const {
    items,
    allOwners,
    customOwners,
    loading: warrantiesLoading,
    error: syncError,
    hasSampleItems,
    retrySync,
    addItem,
    updateItem,
    deleteItem,
    addServiceLog,
    deleteServiceLog,
    addCustomOwner,
    loadSamples,
    clearSamples,
    replaceFromBackup,
  } = useWarranties(user?.uid ?? null);

  const [todayStr] = useState(() => getTodayDateString());
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WarrantyItem | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(() =>
    getItemIdFromHash()
  );
  const [deleteTarget, setDeleteTarget] = useState<WarrantyItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [sampleBusy, setSampleBusy] = useState(false);
  const [importPending, setImportPending] = useState<PendingImportBackup | null>(
    null
  );
  const [importing, setImporting] = useState(false);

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
    async (values: WarrantyFormValues, existingId?: string) => {
      if (existingId) {
        await updateItem(existingId, values);
        showToast(`Updated "${values.name}"`);
      } else {
        await addItem(values);
        showToast(`Added "${values.name}"`);
      }
      setFormOpen(false);
      setEditingItem(null);
    },
    [addItem, updateItem, showToast]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteItem(deleteTarget.id);
      if (selectedItemId === deleteTarget.id) {
        handleBackToList();
      }
      showToast(`Deleted "${deleteTarget.name}"`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to delete warranty',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, deleteItem, selectedItemId, handleBackToList, showToast]);

  const handleAddServiceLog = useCallback(
    async (itemId: string, entry: Omit<ServiceLogEntry, 'id'>) => {
      await addServiceLog(itemId, entry);
      showToast('Service log added');
    },
    [addServiceLog, showToast]
  );

  const handleDeleteServiceLog = useCallback(
    async (itemId: string, logId: string) => {
      await deleteServiceLog(itemId, logId);
      showToast('Service log removed', 'info');
    },
    [deleteServiceLog, showToast]
  );

  const handleLoadSamples = useCallback(async () => {
    if (sampleBusy) return;
    setSampleBusy(true);
    try {
      await loadSamples();
      setFilters(INITIAL_FILTERS);
      showToast('Loaded 3 sample warranties');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to load sample items',
        'error'
      );
    } finally {
      setSampleBusy(false);
    }
  }, [sampleBusy, loadSamples, showToast]);

  const handleClearSamples = useCallback(async () => {
    if (sampleBusy) return;
    setSampleBusy(true);
    try {
      await clearSamples();
      if (selectedItem?.isSample) handleBackToList();
      showToast('Sample items removed', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to remove sample items',
        'error'
      );
    } finally {
      setSampleBusy(false);
    }
  }, [sampleBusy, clearSamples, selectedItem, handleBackToList, showToast]);

  const handleAddOwner = useCallback(
    (name: string) => {
      const added = addCustomOwner(name);
      if (added) {
        showToast(`Added family member "${added}"`, 'info');
      }
    },
    [addCustomOwner, showToast]
  );

  const handleExportBackup = useCallback(() => {
    if (items.length === 0) {
      showToast('No warranties to export yet', 'info');
      return;
    }
    try {
      downloadBackupJson(items, customOwners);
      showToast(`Exported ${items.length} ${items.length === 1 ? 'warranty' : 'warranties'} to JSON`);
    } catch {
      showToast('Unable to export backup JSON', 'error');
    }
  }, [items, customOwners, showToast]);

  const handleImportBackupFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = parseAndValidateBackup(text);
        setImportPending({
          fileName: file.name,
          items: parsed.items,
          customOwners: parsed.customOwners,
        });
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Invalid backup JSON file',
          'error'
        );
      }
    },
    [showToast]
  );

  const handleConfirmImport = useCallback(async () => {
    if (!importPending || importing) return;
    setImporting(true);
    try {
      await replaceFromBackup(importPending.items, importPending.customOwners);
      handleBackToList();
      setFilters(INITIAL_FILTERS);
      showToast(
        `Imported ${importPending.items.length} ${
          importPending.items.length === 1 ? 'warranty' : 'warranties'
        } to your cloud account`
      );
      setImportPending(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to import backup',
        'error'
      );
    } finally {
      setImporting(false);
    }
  }, [importPending, importing, replaceFromBackup, handleBackToList, showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setFilters(INITIAL_FILTERS);
      setFormOpen(false);
      setEditingItem(null);
      setDeleteTarget(null);
      setImportPending(null);
      handleBackToList();
      showToast('Signed out', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to sign out right now',
        'error'
      );
    }
  }, [signOutUser, handleBackToList, showToast]);

  // Keyboard shortcuts: Escape closes overlays or navigates back, `/` focuses search
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (deleteTarget && !deleting) {
          setDeleteTarget(null);
        } else if (importPending && !importing) {
          setImportPending(null);
        } else if (!formOpen && selectedItemId && !isTyping) {
          handleBackToList();
        }
        return;
      }

      if (
        e.key === '/' &&
        !formOpen &&
        !selectedItemId &&
        !deleteTarget &&
        !importPending &&
        !isTyping
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    user,
    formOpen,
    selectedItemId,
    deleteTarget,
    deleting,
    importPending,
    importing,
    handleBackToList,
  ]);

  if (authLoading) {
    return <LoadingScreen message="Checking your session…" />;
  }

  if (!user) {
    return (
      <>
        <AuthGate
          theme={theme}
          signingIn={signingIn}
          error={authError}
          onToggleTheme={toggleTheme}
          onSignIn={signInWithGoogle}
          onDismissError={clearAuthError}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        theme={theme}
        user={user}
        hasItems={items.length > 0}
        onToggleTheme={toggleTheme}
        onAddNew={handleOpenAdd}
        onLogoClick={handleLogoClick}
        onExportBackup={handleExportBackup}
        onImportBackupFile={handleImportBackupFile}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
        {/* Cloud Sync Error Banner */}
        {syncError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="leading-relaxed">{syncError}</span>
            </div>
            <button
              type="button"
              onClick={retrySync}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200 dark:hover:bg-rose-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {warrantiesLoading ? (
          <DashboardLoadingSkeleton />
        ) : selectedItem ? (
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
            onAddServiceLog={handleAddServiceLog}
            onDeleteServiceLog={handleDeleteServiceLog}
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
                  disabled={sampleBusy}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/80 bg-white px-2.5 py-1 font-medium text-emerald-800 transition hover:bg-emerald-100/70 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900"
                >
                  {sampleBusy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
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
                loadingSamples={sampleBusy}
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

      <footer className="border-t border-zinc-200/70 px-4 py-4 text-center text-[11px] text-zinc-400 dark:border-zinc-800/70 dark:text-zinc-500">
        Meyad · Synced in real time via Firebase
        {user.email ? ` · ${user.email}` : ''}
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
          description="This warranty record and its service logs will be permanently removed from your cloud account."
          confirmLabel={deleting ? 'Deleting…' : 'Delete Warranty'}
          tone="danger"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Import Backup Confirmation */}
      {importPending && (
        <ConfirmDialog
          title={`Import ${importPending.items.length} ${
            importPending.items.length === 1 ? 'warranty' : 'warranties'
          }?`}
          description={`Importing "${importPending.fileName}" will replace the warranties currently synced in your account with the ${
            importPending.items.length
          } ${
            importPending.items.length === 1 ? 'record' : 'records'
          } from this backup file.`}
          confirmLabel={importing ? 'Importing…' : 'Replace & Import'}
          tone="warning"
          busy={importing}
          onConfirm={handleConfirmImport}
          onCancel={() => setImportPending(null)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
