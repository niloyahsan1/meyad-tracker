import type { WarrantyItem } from '../types/warranty';
import { addDays, addMonthsClamped, getTodayDateString } from './dates';

export function createSampleItems(
  todayStr: string = getTodayDateString()
): WarrantyItem[] {
  const nowIso = new Date().toISOString();

  // 1. Active (> 60 days left): ~215 days remaining
  const macExpiry = addDays(todayStr, 215);
  const macPurchase = addMonthsClamped(macExpiry, -12);

  // 2. Expiring Soon (<= 60 days left): 28 days remaining
  const tvExpiry = addDays(todayStr, 28);
  const tvPurchase = addMonthsClamped(tvExpiry, -24);
  const tvServiceDate = addDays(todayStr, -110);

  // 3. Expired: 42 days ago
  const sonyExpiry = addDays(todayStr, -42);
  const sonyPurchase = addMonthsClamped(sonyExpiry, -12);

  return [
    {
      id: 'sample-macbook-air-m3',
      name: 'MacBook Air M3 (13-inch)',
      brandModel: 'Apple MRXN3LL/A · 8GB / 256GB',
      serialNumber: 'C02YM4K8Q6L7',
      category: 'Electronics',
      owner: 'Me',
      purchaseDate: macPurchase,
      price: 138000,
      durationPreset: '1y',
      expiryDate: macExpiry,
      warrantyType: 'Official Brand',
      shopName: 'Star Tech',
      shopLocation: 'IDB Bhaban, Agargaon, Dhaka',
      shopPhone: '+880 1709-995400',
      invoiceNumber: 'ST-IDB-2026-48192',
      notes: 'Includes AppleCare 1-year limited international warranty. Keep original box for claims.',
      serviceLogs: [],
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-samsung-tv-43',
      name: 'Crystal UHD 4K Smart TV 43"',
      brandModel: 'Samsung CU7700',
      serialNumber: '08H93ZKR401288W',
      category: 'Home Appliances',
      owner: 'Home / Shared',
      purchaseDate: tvPurchase,
      price: 54500,
      durationPreset: '2y',
      expiryDate: tvExpiry,
      warrantyType: 'Service Warranty',
      shopName: 'Best Electronics',
      shopLocation: 'Dhanmondi Branch, Dhaka',
      shopPhone: '+880 1755-667788',
      invoiceNumber: 'BE-DHN-90214',
      notes: '1-year panel + 2-year service coverage. Remote is not covered.',
      serviceLogs: [
        {
          id: 'sample-log-tv-1',
          date: tvServiceDate,
          note: 'Technician checked HDMI-ARC audio drop; firmware updated, ticket #4412.',
        },
      ],
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-sony-xm5',
      name: 'WH-1000XM5 Wireless Headphones',
      brandModel: 'Sony WH-1000XM5 · Black',
      serialNumber: 'S01-6529384-K',
      category: 'Accessories',
      owner: 'Family',
      purchaseDate: sonyPurchase,
      price: 36000,
      durationPreset: '1y',
      expiryDate: sonyExpiry,
      warrantyType: 'Shop / Replacement',
      shopName: 'Ryans Computers',
      shopLocation: 'Multiplan Center, Elephant Road',
      shopPhone: '+880 1755-554900',
      invoiceNumber: 'RC-MPC-33108',
      notes: 'Claim window passed. Battery replacement available at paid rate.',
      serviceLogs: [],
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
