import { describe, expect, it } from 'vitest';
import type { WarrantyItem } from '../types/warranty';
import { generateWarrantyIcs, getAlertDateForItem } from './ics';

const mockItem: WarrantyItem = {
  id: 'item-123',
  name: 'ThinkPad X1, Gen 12',
  brandModel: 'Lenovo',
  serialNumber: 'PF4AB;99\\1',
  category: 'Electronics',
  owner: 'Me',
  purchaseDate: '2026-01-01',
  price: 185000,
  durationPreset: '1y',
  expiryDate: '2027-01-01',
  warrantyType: 'Official Brand',
  shopName: 'Star Tech',
  shopLocation: 'IDB Bhaban, Dhaka',
  shopPhone: '+8801700000000',
  invoiceNumber: 'INV-123',
  notes: 'Line 1\nLine 2',
  serviceLogs: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ics utility', () => {
  it('sets alert 14 days before expiry when in the future', () => {
    expect(getAlertDateForItem('2027-01-01', '2026-12-01')).toBe('2026-12-18');
  });

  it('clamps alert date to today when less than 14 days remain', () => {
    expect(getAlertDateForItem('2026-12-30', '2026-12-20')).toBe('2026-12-20');
  });

  it('generates RFC 5545 compliant CRLF .ics content with escaped characters and VALARM', () => {
    const ics = generateWarrantyIcs(
      mockItem,
      '2026-12-01',
      new Date('2026-12-01T06:00:00Z')
    );

    expect(ics.includes('\r\n')).toBe(true);
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('VERSION:2.0\r\n');
    expect(ics).toContain('DTSTART:20261218T090000\r\n');
    expect(ics).toContain('DTEND:20261218T093000\r\n');
    expect(ics).toContain('SUMMARY:Warranty Expiry Alert: ThinkPad X1\\, Gen 12\r\n');
    expect(ics).toContain('PF4AB\\;99\\\\1');
    expect(ics).toContain('Line 1\\nLine 2');
    expect(ics).toContain('BEGIN:VALARM\r\n');
    expect(ics).toContain('TRIGGER:PT0M\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
  });
});
