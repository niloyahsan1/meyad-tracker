import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  ClipboardCopy,
  Copy,
  Edit3,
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

interface WarrantyDetailModalProps {
  item: WarrantyItem;
  todayStr: string;
  onClose: () => void;
  onEdit: (item: WarrantyItem) => void;
  onDelete: (item: WarrantyItem) => void;
  onCopySerial: (serial: string) => void;
  onCopySummary: (item: WarrantyItem) => void;
  onDownloadIcs: (item: WarrantyItem) => void;
  onAddServiceLog: (itemId: string, entry: Omit<ServiceLogEntry, 'id'>) => void;
  onDeleteServiceLog: (itemId: string, logId: string) => void;
}

export function WarrantyDetailModal({
  item,
  todayStr,
  onClose,
  onEdit,
  onDelete,
  onCopySerial,
  onCopySummary,
  onDownloadIcs,
  onAddServiceLog,
  onDeleteServiceLog,
}: WarrantyDetailModalProps) {
  const [copiedSerial, setCopiedSerial] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [logDate, setLogDate] = useState(() => getTodayDateString());
  const [logNote, setLogNote] = useState('');

  const metrics = getWarrantyMetrics(item.purchaseDate, item.expiryDate, todayStr);
  const telHref = sanitizePhoneForTel(item.shopPhone);

  const statusMeta = {
    active: {
      dot: 'bg-emerald-600 dark:bg-emerald-500',
      bar: 'bg-emerald-600 dark:bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-400',
      label: 'Active',
    },
    expiring: {
      dot: 'bg-amber-500',
      bar: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-400',
      label: 'Expiring Soon',
    },
    expired: {
      dot: 'bg-rose-500 dark:bg-neutral-500',
      bar: 'bg-neutral-300 dark:bg-neutral-700',
      text: 'text-rose-600 dark:text-neutral-400',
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

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = logNote.trim();
    if (!trimmed) return;
    onAddServiceLog(item.id, {
      date: logDate || getTodayDateString(),
      note: trimmed,
    });
    setLogNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-neutral-950/40 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-drawer-title"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-lg flex-col border-l border-neutral-200 bg-white animate-slide-in-right dark:border-neutral-800 dark:bg-neutral-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusMeta.text}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
              {item.isSample && (
                <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  Sample
                </span>
              )}
            </div>
            <h2
              id="detail-drawer-title"
              className="mt-1.5 text-lg font-semibold tracking-tight text-neutral-900 dark:text-neutral-100"
            >
              {item.name}
            </h2>
            {item.brandModel && (
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                {item.brandModel}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Progress */}
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <span className={`text-sm font-medium tabular-nums ${statusMeta.text}`}>
              {metrics.progressLabel}
            </span>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${statusMeta.bar}`}
                style={{ width: `${metrics.percentRemaining}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
              <span>Bought {formatDisplayDate(item.purchaseDate)}</span>
              <span>Expires {formatDisplayDate(item.expiryDate)}</span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            {item.serialNumber && (
              <button
                type="button"
                onClick={handleCopySerialClick}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                {copiedSerial ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-neutral-500" />
                )}
                <span>{copiedSerial ? 'Copied' : 'Copy Serial'}</span>
              </button>
            )}

            {telHref && (
              <a
                href={`tel:${telHref}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <Phone className="h-3.5 w-3.5 text-neutral-500" />
                <span>Call Shop</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleCopySummaryClick}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              {copiedSummary ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ClipboardCopy className="h-3.5 w-3.5 text-neutral-500" />
              )}
              <span>{copiedSummary ? 'Copied' : 'Copy Summary'}</span>
            </button>

            {metrics.status !== 'expired' && (
              <button
                type="button"
                onClick={() => onDownloadIcs(item)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-neutral-500" />
                <span>Calendar Alert</span>
              </button>
            )}
          </div>

          {/* Coverage Details */}
          <section className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Coverage Details
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Owner</dt>
                <dd className="mt-0.5 font-medium text-neutral-900 dark:text-neutral-100">
                  {item.owner}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Category</dt>
                <dd className="mt-0.5 font-medium text-neutral-900 dark:text-neutral-100">
                  {item.category}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Warranty Type</dt>
                <dd className="mt-0.5 font-medium text-neutral-900 dark:text-neutral-100">
                  {item.warrantyType}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Purchase Price</dt>
                <dd className="mt-0.5 font-medium text-neutral-900 tabular-nums dark:text-neutral-100">
                  {item.price !== null ? `${formatBDT(item.price)} BDT` : '—'}
                </dd>
              </div>
              {item.serialNumber && (
                <div className="col-span-2">
                  <dt className="text-xs text-neutral-500 dark:text-neutral-400">
                    Serial Number / IMEI
                  </dt>
                  <dd className="mt-1 flex items-center justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 font-mono text-xs text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
                    <span className="break-all">{item.serialNumber}</span>
                    <button
                      type="button"
                      onClick={handleCopySerialClick}
                      aria-label="Copy serial number"
                      className="shrink-0 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                    >
                      {copiedSerial ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Seller / Service Info */}
          {(item.shopName || item.shopLocation || item.shopPhone || item.invoiceNumber) && (
            <section className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Seller &amp; Invoice
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {item.shopName && (
                  <li className="flex items-start gap-2.5 text-neutral-800 dark:text-neutral-200">
                    <Store className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                    <span>{item.shopName}</span>
                  </li>
                )}
                {item.shopLocation && (
                  <li className="flex items-start gap-2.5 text-neutral-600 dark:text-neutral-300">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                    <span>{item.shopLocation}</span>
                  </li>
                )}
                {item.shopPhone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-neutral-400" />
                    {telHref ? (
                      <a
                        href={`tel:${telHref}`}
                        className="font-medium text-neutral-900 underline underline-offset-2 hover:text-neutral-600 dark:text-neutral-100 dark:hover:text-neutral-300"
                      >
                        {item.shopPhone}
                      </a>
                    ) : (
                      <span className="text-neutral-700 dark:text-neutral-300">
                        {item.shopPhone}
                      </span>
                    )}
                  </li>
                )}
                {item.invoiceNumber && (
                  <li className="flex items-center gap-2.5 text-neutral-700 dark:text-neutral-300">
                    <Receipt className="h-4 w-4 shrink-0 text-neutral-400" />
                    <span className="font-mono text-xs">{item.invoiceNumber}</span>
                  </li>
                )}
              </ul>
            </section>
          )}

          {/* Notes */}
          {item.notes.trim() && (
            <section className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Notes
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {item.notes}
              </p>
            </section>
          )}

          {/* Service Log */}
          <section className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Service Log ({item.serviceLogs.length})
            </h3>

            <form onSubmit={handleAddLog} className="mt-3 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  aria-label="Service log date"
                  className="h-8 rounded-md border border-neutral-200 bg-white px-2 text-xs text-neutral-800 focus:border-neutral-400 focus:outline-none sm:w-36 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                />
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="e.g. Sent for servicing, ticket #4412"
                  aria-label="Service log note"
                  className="h-8 flex-1 rounded-md border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                />
                <button
                  type="submit"
                  disabled={!logNote.trim()}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-neutral-900 px-3 text-xs font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </form>

            {item.serviceLogs.length > 0 ? (
              <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
                {item.serviceLogs.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <span className="inline-block font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                        {formatDisplayDate(entry.date)}
                      </span>
                      <p className="mt-0.5 text-sm text-neutral-800 dark:text-neutral-200">
                        {entry.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteServiceLog(item.id, entry.id)}
                      title="Delete log entry"
                      aria-label="Delete service log entry"
                      className="shrink-0 rounded p-1 text-neutral-400 transition-colors hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-neutral-400 dark:text-neutral-500">
                No service visits recorded yet.
              </p>
            )}
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900">
          <button
            type="button"
            onClick={() => onDelete(item)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50 dark:border-neutral-700 dark:bg-neutral-950 dark:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-neutral-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Warranty</span>
          </button>
        </div>
      </div>
    </div>
  );
}
