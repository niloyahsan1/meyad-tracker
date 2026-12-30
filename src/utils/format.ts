import type { WarrantyItem } from '../types/warranty';
import { getTodayDateString, getWarrantyMetrics, parseDateParts } from './dates';

const bdtFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatBDT(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—';
  }
  return `৳${bdtFormatter.format(Math.round(amount))}`;
}

export function formatDisplayDate(dateStr: string): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  return `${String(parts.day).padStart(2, '0')} ${MONTH_SHORT[parts.month - 1]} ${parts.year}`;
}

export function sanitizePhoneForTel(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function buildItemSummary(
  item: WarrantyItem,
  todayStr: string = getTodayDateString()
): string {
  const metrics = getWarrantyMetrics(item.purchaseDate, item.expiryDate, todayStr);
  const lines: string[] = [];

  lines.push(`*${item.name}*`);
  if (item.brandModel.trim()) lines.push(`Brand/Model: ${item.brandModel.trim()}`);
  if (item.serialNumber.trim()) lines.push(`Serial/IMEI: ${item.serialNumber.trim()}`);
  lines.push(`Category: ${item.category} | Owner: ${item.owner}`);
  lines.push(`Warranty Type: ${item.warrantyType}`);
  lines.push(`Purchase Date: ${formatDisplayDate(item.purchaseDate)}`);
  lines.push(`Expiry Date: ${formatDisplayDate(item.expiryDate)} (${metrics.shortLabel})`);
  if (item.price !== null) lines.push(`Price: ${formatBDT(item.price)} BDT`);

  const shopBits = [item.shopName.trim(), item.shopLocation.trim()].filter(Boolean);
  if (shopBits.length > 0) lines.push(`Shop: ${shopBits.join(' — ')}`);
  if (item.shopPhone.trim()) lines.push(`Shop Phone: ${item.shopPhone.trim()}`);
  if (item.invoiceNumber.trim()) lines.push(`Invoice/Memo: ${item.invoiceNumber.trim()}`);
  if (item.notes.trim()) lines.push(`Notes: ${item.notes.trim()}`);

  return lines.join('\n');
}

export function slugifyFilename(input: string): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'warranty-item';
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
