import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
    loadSamples,
    clearSamples,
    replaceFromBackup,
  } = useWarranties();

  const [todayStr] = useState(() => getTodayDateString());
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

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
    return sortWarranties(filtered, 'expiring_soonest', todayStr);
  }, [items, filters, todayStr]);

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
        showToast(`Added member "${added}"`, 'info');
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
    <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddNew={handleOpenAdd}
        onExportJson={handleExportJson}
        onImportFile={handleImportFile}
        itemCount={items.length}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        {/* Sample Items Banner */}
        {hasSampleItems && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
            <span>Showing sample warranties.</span>
            <button
              type="button"
              onClick={handleClearSamples}
              className="font-medium text-neutral-900 underline underline-offset-2 transition-colors hover:text-neutral-600 dark:text-neutral-100 dark:hover:text-neutral-300"
            >
              Clear samples
            </button>
          </div>
        )}

        {/* Dashboard Summary Strip */}
        <DashboardSummary
          activeCount={counts.activeCount}
          healthyCount={counts.healthyCount}
          expiringCount={counts.expiringCount}
          expiredCount={counts.expiredCount}
          totalActiveValue={counts.totalActiveValue}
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
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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

      <footer className="border-t border-neutral-200 py-4 text-center text-[11px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-500">
        Meyad · Stored locally in this browser.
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
