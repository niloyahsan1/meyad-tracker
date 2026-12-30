import { useState } from 'react';
import { CalendarPlus, Check, Copy, Phone } from 'lucide-react';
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
      dot: 'bg-emerald-600 dark:bg-emerald-500',
      bar: 'bg-emerald-600 dark:bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-400',
    },
    expiring: {
      dot: 'bg-amber-500',
      bar: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-400',
    },
    expired: {
      dot: 'bg-rose-500 dark:bg-neutral-500',
      bar: 'bg-neutral-300 dark:bg-neutral-700',
      text: 'text-rose-600 dark:text-neutral-400',
    },
  }[metrics.status];

  const metaLine = [item.shopName, item.category, item.warrantyType]
    .filter(Boolean)
    .join(' · ');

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
      className={`flex cursor-pointer flex-col rounded-lg border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-neutral-400 focus:ring-2 focus:ring-neutral-400/40 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600 ${
        metrics.status === 'expired' ? 'opacity-80 hover:opacity-100' : ''
      }`}
    >
      {/* Title + Status */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {item.name}
            </h3>
            {item.isSample && (
              <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                Sample
              </span>
            )}
          </div>
          {item.brandModel && (
            <p className="mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
              {item.brandModel}
            </p>
          )}
        </div>

        <div
          className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-medium tabular-nums ${statusStyles.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusStyles.dot}`} />
          <span>{metrics.shortLabel}</span>
        </div>
      </div>

      {/* Thin progress bar */}
      <div className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${statusStyles.bar}`}
          style={{ width: `${metrics.percentRemaining}%` }}
        />
      </div>

      {/* Expiry + Price */}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
        <span className="text-neutral-500 dark:text-neutral-400">
          Expires {formatDisplayDate(item.expiryDate)}
        </span>
        {item.price !== null && (
          <span className="font-medium text-neutral-900 dark:text-neutral-100">
            {formatBDT(item.price)}
          </span>
        )}
      </div>

      {/* Quiet metadata line */}
      {metaLine && (
        <p className="mt-2.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
          {metaLine}
        </p>
      )}

      {/* Minimal actions */}
      {(item.serialNumber || telHref || metrics.status !== 'expired') && (
        <div
          className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-2.5 dark:border-neutral-800/80"
          onClick={(e) => e.stopPropagation()}
        >
          {item.serialNumber && (
            <button
              type="button"
              onClick={handleCopy}
              title={`Copy serial number: ${item.serialNumber}`}
              className="inline-flex max-w-[180px] items-center gap-1 font-mono text-[11px] text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              {copiedSerial ? (
                <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 shrink-0" />
              )}
              <span className="truncate">
                {copiedSerial ? 'Copied' : item.serialNumber}
              </span>
            </button>
          )}

          {telHref && (
            <a
              href={`tel:${telHref}`}
              title={`Call ${item.shopName || 'shop'}: ${item.shopPhone}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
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
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              <CalendarPlus className="h-3 w-3" />
              <span>Calendar alert</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
