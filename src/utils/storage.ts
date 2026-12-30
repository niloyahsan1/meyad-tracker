import {
  DEFAULT_OWNERS,
  DURATION_PRESETS,
  WARRANTY_CATEGORIES,
  WARRANTY_TYPES,
  type DurationPreset,
  type MeyadBackupData,
  type ServiceLogEntry,
  type WarrantyCategory,
  type WarrantyItem,
  type WarrantyType,
} from '../types/warranty';
import { getTodayDateString, isValidDateString } from './dates';
import { generateId } from './format';

export const ITEMS_STORAGE_KEY = 'meyad_items_v1';
export const OWNERS_STORAGE_KEY = 'meyad_owners_v1';
export const THEME_STORAGE_KEY = 'meyad_theme';

export interface LoadedItemsResult {
  initialized: boolean;
  items: WarrantyItem[];
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asCategory(value: unknown): WarrantyCategory {
  return WARRANTY_CATEGORIES.includes(value as WarrantyCategory)
    ? (value as WarrantyCategory)
    : 'Other';
}

function asWarrantyType(value: unknown): WarrantyType {
  return WARRANTY_TYPES.includes(value as WarrantyType)
    ? (value as WarrantyType)
    : 'Official Brand';
}

function asDurationPreset(value: unknown): DurationPreset {
  const valid = DURATION_PRESETS.some((p) => p.id === value);
  return valid ? (value as DurationPreset) : 'custom';
}

function normalizeServiceLogs(raw: unknown): ServiceLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      id: asString(entry.id) || generateId(),
      date: isValidDateString(asString(entry.date)) ? asString(entry.date) : getTodayDateString(),
      note: asString(entry.note).trim(),
    }))
    .filter((entry) => entry.note.length > 0);
}

function normalizeItem(raw: unknown, index: number): WarrantyItem {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Item #${index + 1} is not a valid object.`);
  }
  const obj = raw as Record<string, unknown>;
  const name = asString(obj.name).trim();
  const purchaseDate = asString(obj.purchaseDate).trim();
  const expiryDate = asString(obj.expiryDate).trim();

  if (!name) {
    throw new Error(`Item #${index + 1} is missing a product name.`);
  }
  if (!isValidDateString(purchaseDate)) {
    throw new Error(`Item "${name}" has an invalid purchase date (${purchaseDate || 'empty'}).`);
  }
  if (!isValidDateString(expiryDate)) {
    throw new Error(`Item "${name}" has an invalid expiry date (${expiryDate || 'empty'}).`);
  }

  let price: number | null = null;
  if (typeof obj.price === 'number' && Number.isFinite(obj.price) && obj.price >= 0) {
    price = obj.price;
  } else if (typeof obj.price === 'string' && obj.price.trim() !== '') {
    const parsed = Number(obj.price);
    if (Number.isFinite(parsed) && parsed >= 0) price = parsed;
  }

  const nowIso = new Date().toISOString();
  const owner = asString(obj.owner).trim() || DEFAULT_OWNERS[0];

  return {
    id: asString(obj.id).trim() || generateId(),
    name,
    brandModel: asString(obj.brandModel).trim(),
    serialNumber: asString(obj.serialNumber).trim(),
    category: asCategory(obj.category),
    owner,
    purchaseDate,
    price,
    durationPreset: asDurationPreset(obj.durationPreset),
    expiryDate,
    warrantyType: asWarrantyType(obj.warrantyType),
    shopName: asString(obj.shopName).trim(),
    shopLocation: asString(obj.shopLocation).trim(),
    shopPhone: asString(obj.shopPhone).trim(),
    invoiceNumber: asString(obj.invoiceNumber).trim(),
    notes: asString(obj.notes),
    serviceLogs: normalizeServiceLogs(obj.serviceLogs),
    isSample: obj.isSample === true ? true : undefined,
    createdAt: asString(obj.createdAt) || nowIso,
    updatedAt: asString(obj.updatedAt) || nowIso,
  };
}

export function normalizeCustomOwners(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const defaultSet = new Set<string>(DEFAULT_OWNERS.map((o) => o.toLowerCase()));
  const seen = new Set<string>();
  const result: string[] = [];

  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (defaultSet.has(key) || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export function loadStoredItems(): LoadedItemsResult {
  try {
    const raw = localStorage.getItem(ITEMS_STORAGE_KEY);
    if (raw === null) {
      return { initialized: false, items: [] };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { initialized: true, items: [] };
    }
    const items: WarrantyItem[] = [];
    for (let i = 0; i < parsed.length; i++) {
      try {
        items.push(normalizeItem(parsed[i], i));
      } catch {
        // Skip corrupted entries while preserving valid ones
      }
    }
    return { initialized: true, items };
  } catch {
    return { initialized: false, items: [] };
  }
}

export function saveStoredItems(items: WarrantyItem[]): void {
  try {
    localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadCustomOwners(): string[] {
  try {
    const raw = localStorage.getItem(OWNERS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeCustomOwners(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveCustomOwners(owners: string[]): void {
  try {
    localStorage.setItem(OWNERS_STORAGE_KEY, JSON.stringify(owners));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function createBackupJson(
  items: WarrantyItem[],
  customOwners: string[]
): string {
  const payload: MeyadBackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    owners: normalizeCustomOwners(customOwners),
    items,
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadBackupJson(
  items: WarrantyItem[],
  customOwners: string[]
): void {
  const json = createBackupJson(items, customOwners);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `meyad-backup-${getTodayDateString()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseAndValidateBackup(rawText: string): {
  items: WarrantyItem[];
  customOwners: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  let rawItems: unknown;
  let rawOwners: unknown = [];

  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.items)) {
      throw new Error('Backup JSON must contain an "items" array.');
    }
    rawItems = obj.items;
    rawOwners = obj.owners ?? [];
  } else {
    throw new Error('Unrecognized backup file format.');
  }

  const items = (rawItems as unknown[]).map((entry, idx) =>
    normalizeItem(entry, idx)
  );

  // Collect custom owners declared in backup + any custom owner referenced by items
  const inferredOwners = items.map((item) => item.owner);
  const declaredOwners = Array.isArray(rawOwners) ? rawOwners : [];
  const customOwners = normalizeCustomOwners([
    ...declaredOwners,
    ...inferredOwners,
  ]);

  return { items, customOwners };
}
