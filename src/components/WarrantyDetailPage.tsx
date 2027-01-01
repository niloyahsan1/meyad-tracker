import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ClipboardCopy,
  Copy,
  Edit3,
  FileText,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Receipt,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type { ServiceLogEntry, WarrantyItem } from '../types/warranty';
import { getTodayDateString, getWarrantyMetrics } from '../utils/dates';
import {
  formatBDT,
  formatDisplayDate,
  sanitizePhoneForTel,
} from '../utils/format';

interface WarrantyDetailPageProps {
  item: WarrantyItem;
  todayStr: string;
  onBack: () => void;
  onEdit: (item: WarrantyItem) => void;
  onDelete: (item: WarrantyItem) => void;
  onCopySerial: (serial: string) => void;
  onCopySummary: (item: WarrantyItem) => void;
  onAddServiceLog: (itemId: string, entry: Omit<ServiceLogEntry, 'id'>) => Promise<void>;
  onDeleteServiceLog: (itemId: string, logId: string) => Promise<void>;
}

export function WarrantyDetailPage({
  item,
  todayStr,
  onBack,
  onEdit,
  onDelete,
  onCopySerial,
  onCopySummary,
  onAddServiceLog,
  onDeleteServiceLog,
}: WarrantyDetailPageProps) {
  const [copiedSerial, setCopiedSerial] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [logDate, setLogDate] = useState(() => getTodayDateString());
  const [logNote, setLogNote] = useState('');
  const [addingLog, setAddingLog] = useState(false);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);
  const [logError, setLogError] = useState<string | null>(null);

  const metrics = getWarrantyMetrics(item.purchaseDate, item.expiryDate, todayStr);
  const telHref = sanitizePhoneForTel(item.shopPhone);
  const hasSellerInfo = Boolean(
    item.shopName || item.shopLocation || item.shopPhone || item.invoiceNumber
  );

  const statusMeta = {
    active: {
      badge:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-500/30',
      bar: 'bg-emerald-500',
      panel:
        'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/25',
      text: 'text-emerald-700 dark:text-emerald-400',
      label: 'Active',
    },
    expiring: {
      badge:
        'bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-500/30',
      bar: 'bg-amber-500',
      panel:
        'border-amber-200/90 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/25',
      text: 'text-amber-700 dark:text-amber-400',
      label: 'Expiring Soon',
    },
    expired: {
      badge:
        'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700',
      bar: 'bg-zinc-300 dark:bg-zinc-700',
      panel:
        'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/80',
      text: 'text-rose-600 dark:text-zinc-400',
      label: 'Expired',
    },
  }[metrics.status];

  const handleCopySerialClick = () => {
    onCopySerial(item.serialNumber);
    setCopiedSerial(true);
    window.setTimeout(() => setCopiedSerial(false), 1600);
  };

  const handleCopySummaryClick = () => {
    onCopySummary(item);
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 1600);
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = logNote.trim();
    if (!trimmed || addingLog) return;

    setLogError(null);
    setAddingLog(true);
    try {
      await onAddServiceLog(item.id, {
        date: logDate || getTodayDateString(),
        note: trimmed,
      });
      setLogNote('');
    } catch (err) {
      setLogError(
        err instanceof Error ? err.message : 'Unable to save service log right now.'
      );
    } finally {
      setAddingLog(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (deletingLogId) return;
    setLogError(null);
    setDeletingLogId(logId);
    try {
      await onDeleteServiceLog(item.id, logId);
    } catch (err) {
      setLogError(
        err instanceof Error ? err.message : 'Unable to remove service log right now.'
      );
    } finally {
      setDeletingLogId(null);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Warranties</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onDelete(item)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/70 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Warranty</span>
          </button>
        </div>
      </div>

      {/* Hero Product Card */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 sm:p-6 dark:border-zinc-800/90 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusMeta.badge}`}
          >
            {statusMeta.label}
          </span>
          {item.isSample && (
            <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              Sample
            </span>
          )}
        </div>

        <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
          {item.name}
        </h2>
        {item.brandModel && (
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {item.brandModel}
          </p>
        )}

        {/* Progress Panel */}
        <div className={`mt-5 rounded-2xl border p-4 ${statusMeta.panel}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-sm font-semibold tabular-nums ${statusMeta.text}`}>
              {metrics.progressLabel}
            </span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/80 ring-1 ring-zinc-200/70 dark:bg-zinc-900 dark:ring-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${statusMeta.bar}`}
              style={{ width: `${metrics.percentRemaining}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
            <span>Bought {formatDisplayDate(item.purchaseDate)}</span>
            <span>Expires {formatDisplayDate(item.expiryDate)}</span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {item.serialNumber && (
            <button
              type="button"
              onClick={handleCopySerialClick}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {copiedSerial ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-zinc-500" />
              )}
              <span>{copiedSerial ? 'Copied!' : 'Copy Serial'}</span>
            </button>
          )}

          {telHref && (
            <a
              href={`tel:${telHref}`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100/80 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Call Shop</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleCopySummaryClick}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {copiedSummary ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <ClipboardCopy className="h-3.5 w-3.5 text-zinc-500" />
            )}
            <span>{copiedSummary ? 'Copied!' : 'Copy Summary'}</span>
          </button>
        </div>
      </section>

      {/* 2-Column Detail Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-5 lg:col-span-2">
          {/* Coverage Details */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800/90 dark:bg-zinc-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Coverage Details
            </h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">Owner</dt>
                <dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
                  {item.owner}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">Category</dt>
                <dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
                  {item.category}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Warranty Type
                </dt>
                <dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-100">
                  {item.warrantyType}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Purchase Price
                </dt>
                <dd className="mt-1 font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {item.price !== null ? `${formatBDT(item.price)} BDT` : '—'}
                </dd>
              </div>
              {item.serialNumber && (
                <div className="col-span-2 sm:col-span-4">
                  <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                    Serial Number / IMEI
                  </dt>
                  <dd className="mt-1 flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                    <span className="break-all">{item.serialNumber}</span>
                    <button
                      type="button"
                      onClick={handleCopySerialClick}
                      aria-label="Copy serial number"
                      className="shrink-0 rounded-md p-1 text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      {copiedSerial ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Notes */}
          {item.notes.trim() && (
            <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800/90 dark:bg-zinc-900">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                <FileText className="h-3.5 w-3.5" />
                Notes
              </h3>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {item.notes}
              </p>
            </section>
          )}

          {/* Service Log */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800/90 dark:bg-zinc-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Service Log ({item.serviceLogs.length})
            </h3>

            <form onSubmit={handleAddLog} className="mt-3.5 space-y-2">
              {logError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {logError}
                </div>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  disabled={addingLog}
                  aria-label="Service log date"
                  className="h-9 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:w-36 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                />
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  disabled={addingLog}
                  placeholder="e.g. Sent for servicing, ticket #4412"
                  aria-label="Service log note"
                  className="h-9 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  disabled={!logNote.trim() || addingLog}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-zinc-900 px-3.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  {addingLog ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>{addingLog ? 'Saving…' : 'Add'}</span>
                </button>
              </div>
            </form>

            {item.serviceLogs.length > 0 ? (
              <ul className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
                {item.serviceLogs.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <span className="inline-block font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {formatDisplayDate(entry.date)}
                      </span>
                      <p className="mt-0.5 text-sm text-zinc-800 dark:text-zinc-200">
                        {entry.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(entry.id)}
                      disabled={deletingLogId === entry.id}
                      title="Delete log entry"
                      aria-label="Delete service log entry"
                      className="shrink-0 rounded-md p-1 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      {deletingLogId === entry.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3.5 text-xs text-zinc-400 dark:text-zinc-500">
                No service visits or claim notes recorded yet.
              </p>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* Seller & Invoice */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800/90 dark:bg-zinc-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Seller &amp; Invoice
            </h3>
            {hasSellerInfo ? (
              <ul className="mt-3.5 space-y-3 text-sm">
                {item.shopName && (
                  <li className="flex items-start gap-2.5 text-zinc-800 dark:text-zinc-200">
                    <Store className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                    <span className="font-medium">{item.shopName}</span>
                  </li>
                )}
                {item.shopLocation && (
                  <li className="flex items-start gap-2.5 text-zinc-600 dark:text-zinc-300">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                    <span>{item.shopLocation}</span>
                  </li>
                )}
                {item.shopPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-zinc-400" />
                    {telHref ? (
                      <a
                        href={`tel:${telHref}`}
                        className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {item.shopPhone}
                      </a>
                    ) : (
                      <span className="text-zinc-700 dark:text-zinc-300">
                        {item.shopPhone}
                      </span>
                    )}
                  </li>
                )}
                {item.invoiceNumber && (
                  <li className="flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300">
                    <Receipt className="h-4 w-4 shrink-0 text-zinc-400" />
                    <span className="font-mono text-xs">{item.invoiceNumber}</span>
                  </li>
                )}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
                No seller details recorded.
              </p>
            )}
          </section>

          {/* Warranty Timeline */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800/90 dark:bg-zinc-900">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              <Calendar className="h-3.5 w-3.5" />
              Warranty Timeline
            </h3>
            <dl className="mt-3.5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Purchase Date
                </dt>
                <dd className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                  {formatDisplayDate(item.purchaseDate)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Expiry Date
                </dt>
                <dd className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                  {formatDisplayDate(item.expiryDate)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Total Coverage
                </dt>
                <dd className="font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {metrics.totalDays} days
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
