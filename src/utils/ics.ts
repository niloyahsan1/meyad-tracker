import { ALERT_LEAD_DAYS, type WarrantyItem } from '../types/warranty';
import { addDays, getTodayDateString } from './dates';
import { formatDisplayDate, slugifyFilename } from './format';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toCompactDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

function formatUtcTimestamp(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function getAlertDateForItem(
  expiryDate: string,
  todayStr: string = getTodayDateString()
): string {
  const target = addDays(expiryDate, -ALERT_LEAD_DAYS);
  if (target < todayStr) {
    return todayStr;
  }
  return target;
}

export function generateWarrantyIcs(
  item: WarrantyItem,
  todayStr: string = getTodayDateString(),
  now: Date = new Date()
): string {
  const alertDate = getAlertDateForItem(item.expiryDate, todayStr);
  const compactDate = toCompactDate(alertDate);
  const dtStamp = formatUtcTimestamp(now);
  const uid = `meyad-${item.id}@meyad.local`;

  const descriptionLines: string[] = [
    `Warranty expires on ${formatDisplayDate(item.expiryDate)}.`,
    `Product: ${item.name}`,
  ];
  if (item.brandModel.trim()) descriptionLines.push(`Brand/Model: ${item.brandModel.trim()}`);
  if (item.serialNumber.trim()) descriptionLines.push(`Serial/IMEI: ${item.serialNumber.trim()}`);
  descriptionLines.push(`Warranty Type: ${item.warrantyType}`);
  descriptionLines.push(`Owner: ${item.owner}`);
  if (item.shopName.trim()) {
    const loc = item.shopLocation.trim() ? ` (${item.shopLocation.trim()})` : '';
    descriptionLines.push(`Shop: ${item.shopName.trim()}${loc}`);
  }
  if (item.shopPhone.trim()) descriptionLines.push(`Shop Phone: ${item.shopPhone.trim()}`);
  if (item.invoiceNumber.trim()) descriptionLines.push(`Invoice #: ${item.invoiceNumber.trim()}`);
  if (item.notes.trim()) descriptionLines.push(`Notes: ${item.notes.trim()}`);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Meyad//Warranty Tracker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${compactDate}T090000`,
    `DTEND:${compactDate}T093000`,
    `SUMMARY:${escapeIcsText(`Warranty Expiry Alert: ${item.name}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Warranty expiring soon for ${item.name}`)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n') + '\r\n';
}

export function downloadWarrantyIcs(item: WarrantyItem): void {
  const icsContent = generateWarrantyIcs(item);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFilename(item.name)}-warranty-alert.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
