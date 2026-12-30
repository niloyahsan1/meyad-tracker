export const WARRANTY_CATEGORIES = [
  'Electronics',
  'Home Appliances',
  'Accessories',
  'Furniture',
  'Other',
] as const;

export type WarrantyCategory = (typeof WARRANTY_CATEGORIES)[number];

export const WARRANTY_TYPES = [
  'Official Brand',
  'Shop / Replacement',
  'Parts Only',
  'Service Warranty',
] as const;

export type WarrantyType = (typeof WARRANTY_TYPES)[number];

export const DURATION_PRESETS = [
  { id: '6m', label: '6 Months', shortLabel: '6M', months: 6 },
  { id: '1y', label: '1 Year', shortLabel: '1Y', months: 12 },
  { id: '2y', label: '2 Years', shortLabel: '2Y', months: 24 },
  { id: '3y', label: '3 Years', shortLabel: '3Y', months: 36 },
  { id: '5y', label: '5 Years', shortLabel: '5Y', months: 60 },
  { id: 'custom', label: 'Custom', shortLabel: 'Custom', months: null },
] as const;

export type DurationPreset = (typeof DURATION_PRESETS)[number]['id'];

export type WarrantyStatus = 'active' | 'expiring' | 'expired';

export type StatusFilter = 'all' | WarrantyStatus;

export type SortOption =
  | 'expiring_soonest'
  | 'newest_purchase'
  | 'highest_price'
  | 'alphabetical';

export const DEFAULT_OWNERS = ['Me', 'Home / Shared', 'Family'] as const;

export interface ServiceLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  note: string;
}

export interface WarrantyItem {
  id: string;
  name: string;
  brandModel: string;
  serialNumber: string;
  category: WarrantyCategory;
  owner: string;
  purchaseDate: string; // YYYY-MM-DD
  price: number | null;
  durationPreset: DurationPreset;
  expiryDate: string; // YYYY-MM-DD
  warrantyType: WarrantyType;
  shopName: string;
  shopLocation: string;
  shopPhone: string;
  invoiceNumber: string;
  notes: string;
  serviceLogs: ServiceLogEntry[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WarrantyFormValues = Omit<
  WarrantyItem,
  'id' | 'createdAt' | 'updatedAt' | 'isSample'
>;

export interface MeyadBackupData {
  version: 1;
  exportedAt: string;
  owners: string[];
  items: WarrantyItem[];
}

export interface FilterState {
  owner: string; // 'All' or exact owner name
  category: 'All' | WarrantyCategory;
  status: StatusFilter;
  query: string;
}

export const EXPIRING_SOON_DAYS = 60;
export const ALERT_LEAD_DAYS = 14;
