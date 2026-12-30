import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  Copy,
  Phone,
  Store,
  User,
} from 'lucide-react';
import type { WarrantyItem } from '../types/warranty';
import { getWarrantyMetrics } from '../utils/dates';
import {
  formatBDT,
  formatDisplayDate,
  sanitizePhoneForTel,
} from '../utils/format';

interface WarrantyCardProps {
  item: WarrantyItem;
  todayStr: string;
  onOpen: (item: WarrantyItem) => void;
  onCopySerial: (serial: string) => void;
  onDownloadIcs: (item: WarrantyItem) => void;
}

export function WarrantyCard({
  item,
  todayStr,
  onOpen,
  onCopySerial,
  onDownloadIcs,
}: WarrantyCardProps) {
  const [copiedSerial, setCopiedSerial] = useState(false);
  const metrics = getWarrantyMetrics(item.purchaseDate, item.expiryDate, todayStr);
  const telHref = sanitizePhoneForTel(item.shopPhone);

  const statusStyles = {
    active: {
      accent: 'bg-emerald-500',
      badge:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30',
      bar: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-400',
      label: 'Active',
      border: 'hover:border-emerald-300 dark:hover:border-emerald-800',
    },
    expiring: {
      accent: 'bg-amber-500',
      badge:
        'bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30',
      bar: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-400',
      label: 'Expiring Soon',
      border:
        'border-amber-200/90 hover:border-amber-400 dark:border-amber-900/60 dark:hover:border-amber-600',
    },
    expired: {
      accent: 'bg-rose-400 dark:bg-zinc-600',
      badge:
        'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700',
      bar: 'bg-zinc-300 dark:bg-zinc-700',
      text: 'text-rose-600 dark:text-zinc-400',
      label: 'Expired',
      border: 'hover:border-zinc-300 dark:hover:border-zinc-700',
    },
  }[metrics.status];

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopySerial(item.serialNumber);
    setCopiedSerial(true);
    window.setTimeout(() => setCopiedSerial(false), 1600);
  };

  return (
    <article
      onClick={() => onOpen(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(item);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View warranty details for ${item.name}`}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-4 text-left shadow-xs transition duration-150 hover:-translate-y-0.5 hover:shadow-md focus:ring-2 focus:ring-emerald-500/40 focus:outline-none dark:border-zinc-800/90 dark:bg-zinc-900 ${statusStyles.border} ${
        metrics.status === 'expired' ? 'opacity-85 hover:opacity-100' : ''
      }`}
    >
      {/* Left accent stripe */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${statusStyles.accent}`}
      />

      {/* Top row: Title + Status Badge */}
      <div className="flex items-start justify-between gap-3 pl-1">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">
              {item.name}
            </h3>
            {item.isSample && (
              <span className="inline-flex shrink-0 items-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                Sample
              </span>
            )}
          </div>
          {item.brandModel && (
            <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
              {item.brandModel}
            </p>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusStyles.badge}`}
        >
          {statusStyles.label}
        </span>
      </div>

      {/* Meta pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-1 text-[11px]">
        <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
          <User className="h-3 w-3 text-zinc-400" />
          {item.owner}
        </span>
        <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
          {item.category}
        </span>
        <span className="rounded-md border border-zinc-200 px-2 py-0.5 text-zinc-500 dark:border-zinc-700/80 dark:text-zinc-400">
          {item.warrantyType}
        </span>
      </div>

      {/* Progress Bar & Dates */}
      <div className="mt-4 pl-1">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className={`font-semibold tabular-nums ${statusStyles.text}`}>
            {metrics.shortLabel}
          </span>
          <span className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
            Ends {formatDisplayDate(item.expiryDate)}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${statusStyles.bar}`}
            style={{ width: `${metrics.percentRemaining}%` }}
          />
        </div>
      </div>

      {/* Shop & Price row */}
      <div className="mt-3.5 flex items-center justify-between gap-2 pl-1 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex min-w-0 items-center gap-1.5 truncate">
          {item.shopName ? (
            <>
              <Store className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">{item.shopName}</span>
            </>
          ) : (
            <span className="text-zinc-400 dark:text-zinc-500">No shop recorded</span>
          )}
        </div>
        {item.price !== null && (
          <span className="shrink-0 font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
            {formatBDT(item.price)}
          </span>
        )}
      </div>

      {/* Quick Actions row */}
      {(item.serialNumber || telHref || metrics.status !== 'expired') && (
        <div
          className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-3 pl-1 dark:border-zinc-800/80"
          onClick={(e) => e.stopPropagation()}
        >
          {item.serialNumber && (
            <button
              type="button"
              onClick={handleCopy}
              title={`Copy serial number: ${item.serialNumber}`}
              className="inline-flex h-7 max-w-[170px] items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 font-mono text-[11px] font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {copiedSerial ? (
                <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 shrink-0 text-zinc-400" />
              )}
              <span className="truncate">
                {copiedSerial ? 'Copied!' : item.serialNumber}
              </span>
            </button>
          )}

          {telHref && (
            <a
              href={`tel:${telHref}`}
              title={`Call ${item.shopName || 'shop'}: ${item.shopPhone}`}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-[11px] font-medium text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300"
            >
              <Phone className="h-3 w-3" />
              <span>Call</span>
            </a>
          )}

          {metrics.status !== 'expired' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownloadIcs(item);
              }}
              title="Download calendar alert (.ics) 14 days before expiry"
              className="ml-auto inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-[11px] font-medium text-zinc-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300"
            >
              <CalendarPlus className="h-3 w-3" />
              <span>Alert</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
