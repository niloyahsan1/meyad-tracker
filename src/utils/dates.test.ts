import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonthsClamped,
  calculateExpiryDate,
  diffDays,
  getWarrantyMetrics,
} from './dates';

describe('dates utility', () => {
  it('handles leap years accurately when adding years or months', () => {
    expect(addMonthsClamped('2024-02-29', 12)).toBe('2025-02-28');
    expect(addMonthsClamped('2024-02-29', 48)).toBe('2028-02-29');
    expect(calculateExpiryDate('2024-02-29', '1y')).toBe('2025-02-28');
    expect(calculateExpiryDate('2024-02-29', '2y')).toBe('2026-02-28');
    expect(calculateExpiryDate('2024-02-29', '3y')).toBe('2027-02-28');
    expect(calculateExpiryDate('2024-02-29', '5y')).toBe('2029-02-28');
  });

  it('clamps month-end dates properly when adding 6 months', () => {
    expect(calculateExpiryDate('2026-01-31', '6m')).toBe('2026-07-31');
    expect(calculateExpiryDate('2026-08-31', '6m')).toBe('2027-02-28');
    expect(calculateExpiryDate('2026-03-31', '6m')).toBe('2026-09-30');
    expect(calculateExpiryDate('2027-08-31', '6m')).toBe('2028-02-29');
  });

  it('computes day differences and addDays safely across leap years', () => {
    expect(diffDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(diffDays('2025-02-28', '2025-03-01')).toBe(1);
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDays('2026-01-05', -14)).toBe('2025-12-22');
  });

  it('computes warranty status thresholds and progress percentages', () => {
    const active = getWarrantyMetrics('2026-01-01', '2027-01-01', '2026-06-01');
    expect(active.status).toBe('active');
    expect(active.daysRemaining).toBe(214);
    expect(active.totalDays).toBe(365);
    expect(active.percentRemaining).toBe(59);
    expect(active.progressLabel).toBe('214 of 365 days left — 59% remaining');

    const expiringBoundary = getWarrantyMetrics('2026-01-01', '2026-03-02', '2026-01-01');
    expect(expiringBoundary.daysRemaining).toBe(60);
    expect(expiringBoundary.status).toBe('expiring');

    const activeBoundary = getWarrantyMetrics('2026-01-01', '2026-03-03', '2026-01-01');
    expect(activeBoundary.daysRemaining).toBe(61);
    expect(activeBoundary.status).toBe('active');

    const today = getWarrantyMetrics('2025-01-01', '2026-01-01', '2026-01-01');
    expect(today.status).toBe('expiring');
    expect(today.shortLabel).toBe('Expires today');
    expect(today.percentRemaining).toBe(0);

    const expired = getWarrantyMetrics('2025-01-01', '2026-01-01', '2026-01-15');
    expect(expired.status).toBe('expired');
    expect(expired.daysRemaining).toBe(-14);
    expect(expired.percentRemaining).toBe(0);
    expect(expired.progressLabel).toBe('Expired 14 days ago');
  });
});
