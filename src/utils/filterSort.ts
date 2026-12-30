import type { FilterState, SortOption, WarrantyItem } from '../types/warranty';
import { getTodayDateString, getWarrantyMetrics } from './dates';

export function filterWarranties(
  items: WarrantyItem[],
  filters: FilterState,
  todayStr: string = getTodayDateString()
): WarrantyItem[] {
  const query = filters.query.trim().toLowerCase();

  return items.filter((item) => {
    if (filters.owner !== 'All' && item.owner !== filters.owner) {
      return false;
    }

    if (filters.category !== 'All' && item.category !== filters.category) {
      return false;
    }

    if (filters.status !== 'all') {
      const { status } = getWarrantyMetrics(
        item.purchaseDate,
        item.expiryDate,
        todayStr
      );
      if (status !== filters.status) return false;
    }

    if (query) {
      const haystack = [
        item.name,
        item.brandModel,
        item.shopName,
        item.serialNumber,
        item.invoiceNumber,
        item.owner,
        item.shopLocation,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function sortWarranties(
  items: WarrantyItem[],
  sortBy: SortOption,
  todayStr: string = getTodayDateString()
): WarrantyItem[] {
  const copy = [...items];

  switch (sortBy) {
    case 'expiring_soonest':
      return copy.sort((a, b) => {
        const daysA = getWarrantyMetrics(a.purchaseDate, a.expiryDate, todayStr).daysRemaining;
        const daysB = getWarrantyMetrics(b.purchaseDate, b.expiryDate, todayStr).daysRemaining;
        const expiredA = daysA < 0;
        const expiredB = daysB < 0;

        if (expiredA !== expiredB) {
          return expiredA ? 1 : -1;
        }
        // Active / expiring: soonest first (ascending)
        if (!expiredA) {
          return daysA - daysB || a.name.localeCompare(b.name);
        }
        // Expired: most recently expired first (descending)
        return daysB - daysA || a.name.localeCompare(b.name);
      });

    case 'newest_purchase':
      return copy.sort(
        (a, b) =>
          b.purchaseDate.localeCompare(a.purchaseDate) ||
          a.name.localeCompare(b.name)
      );

    case 'highest_price':
      return copy.sort(
        (a, b) => (b.price ?? -1) - (a.price ?? -1) || a.name.localeCompare(b.name)
      );

    case 'alphabetical':
      return copy.sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      );

    default:
      return copy;
  }
}

export function computeDashboardCounts(
  items: WarrantyItem[],
  todayStr: string = getTodayDateString()
) {
  let healthyCount = 0;
  let expiringCount = 0;
  let expiredCount = 0;
  let totalActiveValue = 0;

  for (const item of items) {
    const { status } = getWarrantyMetrics(item.purchaseDate, item.expiryDate, todayStr);
    if (status === 'active') {
      healthyCount += 1;
      totalActiveValue += item.price ?? 0;
    } else if (status === 'expiring') {
      expiringCount += 1;
      totalActiveValue += item.price ?? 0;
    } else {
      expiredCount += 1;
    }
  }

  return {
    total: items.length,
    activeCount: healthyCount + expiringCount, // total non-expired
    healthyCount, // > 60 days remaining
    expiringCount, // 0..60 days remaining
    expiredCount, // < 0 days remaining
    totalActiveValue,
  };
}
