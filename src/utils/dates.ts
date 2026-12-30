import {
  DURATION_PRESETS,
  EXPIRING_SOON_DAYS,
  type DurationPreset,
  type WarrantyStatus,
} from '../types/warranty';

export interface DateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface WarrantyMetrics {
  daysRemaining: number;
  totalDays: number;
  percentRemaining: number;
  status: WarrantyStatus;
  shortLabel: string;
  progressLabel: string;
}

const MS_PER_DAY = 86_400_000;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function getTodayDateString(): string {
  const now = new Date();
  return formatDateParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function formatDateParts(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysInMonth(year: number, month: number): number {
  // month is 1-12; passing (year, month, 0) yields the last day of `month`
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseDateParts(dateStr: string): DateParts | null {
  const match = DATE_RE.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

export function isValidDateString(dateStr: string): boolean {
  return parseDateParts(dateStr) !== null;
}

function toUtcMs(parts: DateParts): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const from = parseDateParts(fromDateStr);
  const to = parseDateParts(toDateStr);
  if (!from || !to) return 0;
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

export function addDays(dateStr: string, days: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  const utc = new Date(toUtcMs(parts) + days * MS_PER_DAY);
  return formatDateParts(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate()
  );
}

export function addMonthsClamped(dateStr: string, months: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  const totalMonthIndex = parts.year * 12 + (parts.month - 1) + months;
  const targetYear = Math.floor(totalMonthIndex / 12);
  const targetMonthIndex = ((totalMonthIndex % 12) + 12) % 12;
  const targetMonth = targetMonthIndex + 1;
  const maxDay = getDaysInMonth(targetYear, targetMonth);
  const clampedDay = Math.min(parts.day, maxDay);
  return formatDateParts(targetYear, targetMonth, clampedDay);
}

export function calculateExpiryDate(
  purchaseDate: string,
  preset: DurationPreset
): string {
  const config = DURATION_PRESETS.find((p) => p.id === preset);
  if (!config || config.months === null) return purchaseDate;
  return addMonthsClamped(purchaseDate, config.months);
}

export function getWarrantyStatus(daysRemaining: number): WarrantyStatus {
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= EXPIRING_SOON_DAYS) return 'expiring';
  return 'active';
}

export function getWarrantyMetrics(
  purchaseDate: string,
  expiryDate: string,
  todayStr: string = getTodayDateString()
): WarrantyMetrics {
  const daysRemaining = diffDays(todayStr, expiryDate);
  const totalDays = Math.max(1, diffDays(purchaseDate, expiryDate));
  const clampedRemaining = Math.max(0, Math.min(totalDays, daysRemaining));
  const percentRemaining =
    daysRemaining <= 0 ? 0 : Math.round((clampedRemaining / totalDays) * 100);
  const status = getWarrantyStatus(daysRemaining);

  let shortLabel: string;
  let progressLabel: string;

  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    shortLabel = overdue === 1 ? 'Expired 1d ago' : `Expired ${overdue}d ago`;
    progressLabel =
      overdue === 1 ? 'Expired 1 day ago' : `Expired ${overdue} days ago`;
  } else if (daysRemaining === 0) {
    shortLabel = 'Expires today';
    progressLabel = 'Expires today — last day of coverage';
  } else if (daysRemaining === 1) {
    shortLabel = '1 day left';
    progressLabel = `1 of ${totalDays} days left — ${percentRemaining}% remaining`;
  } else {
    shortLabel = `${daysRemaining} days left`;
    progressLabel = `${daysRemaining} of ${totalDays} days left — ${percentRemaining}% remaining`;
  }

  return {
    daysRemaining,
    totalDays,
    percentRemaining,
    status,
    shortLabel,
    progressLabel,
  };
}
