import { describe, expect, it } from 'vitest';
import {
  computeDashboardCounts,
  filterWarranties,
  sortWarranties,
} from './filterSort';
import { createSampleItems } from './sampleData';

describe('filterSort utility', () => {
  const today = '2026-12-30';
  const items = createSampleItems(today);

  it('computes accurate dashboard counts and active value total', () => {
    const counts = computeDashboardCounts(items, today);
    expect(counts.total).toBe(3);
    expect(counts.healthyCount).toBe(1);
    expect(counts.expiringCount).toBe(1);
    expect(counts.activeCount).toBe(2);
    expect(counts.expiredCount).toBe(1);
    expect(counts.totalActiveValue).toBe(138000 + 54500);
  });

  it('filters by owner, category, status, and instant search query', () => {
    expect(
      filterWarranties(
        items,
        { owner: 'Home / Shared', category: 'All', status: 'all', query: '' },
        today
      ).map((i) => i.id)
    ).toEqual(['sample-samsung-tv-43']);

    expect(
      filterWarranties(
        items,
        { owner: 'All', category: 'All', status: 'expiring', query: '' },
        today
      ).map((i) => i.id)
    ).toEqual(['sample-samsung-tv-43']);

    // Search by serial number
    expect(
      filterWarranties(
        items,
        { owner: 'All', category: 'All', status: 'all', query: 'c02ym4k8' },
        today
      ).map((i) => i.id)
    ).toEqual(['sample-macbook-air-m3']);

    // Search by shop name
    expect(
      filterWarranties(
        items,
        { owner: 'All', category: 'All', status: 'all', query: 'ryans' },
        today
      ).map((i) => i.id)
    ).toEqual(['sample-sony-xm5']);
  });

  it('sorts by expiring soonest with active/expiring before expired', () => {
    const sorted = sortWarranties(items, 'expiring_soonest', today);
    expect(sorted.map((i) => i.id)).toEqual([
      'sample-samsung-tv-43', // 28 days left
      'sample-macbook-air-m3', // 215 days left
      'sample-sony-xm5', // expired 42 days ago
    ]);

    const byPrice = sortWarranties(items, 'highest_price', today);
    expect(byPrice.map((i) => i.id)).toEqual([
      'sample-macbook-air-m3',
      'sample-samsung-tv-43',
      'sample-sony-xm5',
    ]);
  });
});
