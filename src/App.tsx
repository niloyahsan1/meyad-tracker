import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardSummary } from './components/DashboardSummary';
import { EmptyState } from './components/EmptyState';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { ToastContainer } from './components/ToastContainer';
import { WarrantyCard } from './components/WarrantyCard';
import { WarrantyDetailModal } from './components/WarrantyDetailModal';
import { WarrantyFormModal } from './components/WarrantyFormModal';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useWarranties } from './hooks/useWarranties';
import type {
  FilterState,
  SortOption,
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
import { downloadWarrantyIcs } from './utils/ics';
import { downloadBackupJson, parseAndValidateBackup } from './utils/storage';

const INITIAL_FILTERS: FilterState = {
  owner: 'All',
  category: 'All',
  status: 'all',
  query: '',
};

interface PendingImport {
  fileName: string;
  items: WarrantyItem[];
  customOwners: string[];
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { toasts, showToast, dismissToast } = useToast();
  const {
    items,
    allOwners,
    customOwners,
    hasSampleItems,
    addItem,
    updateItem,
    deleteItem,
    addServiceLog,
    deleteServiceLog,
    addCustomOwner,
    removeCustomOwner,
    loadSamples,
    clearSamples,
    replaceFromBackup,
  } = useWarranties();

  const [todayStr] = useState(() => getTodayDateString());
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('expiring_soonest');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WarrantyItem | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WarrantyItem | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  const counts = useMemo(
    () => computeDashboardCounts(items, todayStr),
    [items, todayStr]
  );

  const visibleItems = useMemo(() => {
    const filtered = filterWarranties(items, filters, todayStr);
    return sortWarranties(filtered, sortBy, todayStr);
  }, [items, filters, sortBy, todayStr]);

  const handleChangeFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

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
    setSelectedItemId(null);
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
      setSelectedItemId(null);
    }
    showToast(`Deleted "${deleteTarget.name}"`, 'info');
    setDeleteTarget(null);
  }, [deleteTarget, deleteItem, selectedItemId, showToast]);

  const handleExportJson = useCallback(() => {
    downloadBackupJson(items, customOwners);
    showToast(`Exported ${items.length} warrant${items.length === 1 ? 'y' : 'ies'} as JSON`);
  }, [items, customOwners, showToast]);

  const handleImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = typeof reader.result === 'string' ? reader.result : '';
          const result = parseAndValidateBackup(text);
          setPendingImport({
            fileName: file.name,
            items: result.items,
            customOwners: result.customOwners,
          });
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Failed to parse backup file.',
            'error'
          );
        }
      };
      reader.onerror = () => {
        showToast('Failed to read the selected file.', 'error');
      };
      reader.readAsText(file);
    },
    [showToast]
  );

  const handleConfirmImport = useCallback(() => {
    if (!pendingImport) return;
    replaceFromBackup(pendingImport.items, pendingImport.customOwners);
    setFilters(INITIAL_FILTERS);
    setSelectedItemId(null);
    showToast(
      `Imported ${pendingImport.items.length} warrant${pendingImport.items.length === 1 ? 'y' : 'ies'}`
    );
    setPendingImport(null);
  }, [pendingImport, replaceFromBackup, showToast]);

  const handleDownloadIcs = useCallback(
    (item: WarrantyItem) => {
      downloadWarrantyIcs(item);
      showToast(`Calendar alert downloaded for "${item.name}"`, 'info');
    },
    [showToast]
  );

  const handleLoadSamples = useCallback(() => {
    loadSamples();
    setFilters(INITIAL_FILTERS);
    showToast('Loaded 3 sample warranties');
  }, [loadSamples, showToast]);

  const handleClearSamples = useCallback(() => {
    clearSamples();
    if (selectedItem?.isSample) setSelectedItemId(null);
    showToast('Sample items removed', 'info');
  }, [clearSamples, selectedItem, showToast]);

  const handleAddOwner = useCallback(
    (name: string) => {
      const added = addCustomOwner(name);
      if (added) {
        showToast(`Added family member "${added}"`, 'info');
      }
    },
    [addCustomOwner, showToast]
  );

  // Keyboard shortcuts: Escape closes overlays, `/` focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingImport) {
          setPendingImport(null);
        } else if (deleteTarget) {
          setDeleteTarget(null);
        } else if (formOpen) {
          setFormOpen(false);
          setEditingItem(null);
        } else if (selectedItemId) {
          setSelectedItemId(null);
        }
        return;
      }

      if (e.key === '/' && !formOpen && !selectedItemId && !deleteTarget && !pendingImport) {
        const target = e.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (!isTyping) {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formOpen, selectedItemId, deleteTarget, pendingImport]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddNew={handleOpenAdd}
        onExportJson={handleExportJson}
        onImportFile={handleImportFile}
        itemCount={items.length}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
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
          totalActiveValue={counts.totalActiveValue}
          currentStatus={filters.status}
          onSelectStatus={(status) => handleChangeFilters({ status })}
        />

        {/* Filter, Search & Sort */}
        {items.length > 0 && (
          <FilterBar
            filters={filters}
            sortBy={sortBy}
            owners={allOwners}
            counts={counts}
            searchInputRef={searchInputRef}
            onChangeFilters={handleChangeFilters}
            onChangeSort={setSortBy}
            onAddOwner={handleAddOwner}
            onRemoveOwner={removeCustomOwner}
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
                  onOpen={(opened) => setSelectedItemId(opened.id)}
                  onCopySerial={(serial) => copyText(serial, 'Serial number')}
                  onDownloadIcs={handleDownloadIcs}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-zinc-200/70 py-4 text-center text-[11px] text-zinc-400 dark:border-zinc-800/70 dark:text-zinc-500">
        Meyad · Stored locally in your browser via <code className="font-mono">localStorage</code> · Export JSON regularly to keep a backup
      </footer>

      {/* Detail Slide-over */}
      {selectedItem && (
        <WarrantyDetailModal
          item={selectedItem}
          todayStr={todayStr}
          onClose={() => setSelectedItemId(null)}
          onEdit={handleOpenEdit}
          onDelete={(target) => setDeleteTarget(target)}
          onCopySerial={(serial) => copyText(serial, 'Serial number')}
          onCopySummary={(target) =>
            copyText(buildItemSummary(target, todayStr), 'Warranty summary')
          }
          onDownloadIcs={handleDownloadIcs}
          onAddServiceLog={(itemId, entry) => {
            addServiceLog(itemId, entry);
            showToast('Service log added');
          }}
          onDeleteServiceLog={(itemId, logId) => {
            deleteServiceLog(itemId, logId);
            showToast('Service log removed', 'info');
          }}
        />
      )}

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

      {/* Import Confirmation */}
      {pendingImport && (
        <ConfirmDialog
          title="Replace existing records?"
          description={`Importing "${pendingImport.fileName}" will replace your current ${items.length} warrant${items.length === 1 ? 'y' : 'ies'} with ${pendingImport.items.length} item${pendingImport.items.length === 1 ? '' : 's'}${pendingImport.customOwners.length > 0 ? ` and ${pendingImport.customOwners.length} custom member${pendingImport.customOwners.length === 1 ? '' : 's'}` : ''}.`}
          confirmLabel="Import & Replace"
          tone="warning"
          onConfirm={handleConfirmImport}
          onCancel={() => setPendingImport(null)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
