import { describe, expect, it } from 'vitest';
import {
  createBackupJson,
  normalizeWarrantyDoc,
  parseAndValidateBackup,
  serializeWarrantyForFirestore,
} from './storage';
import type { WarrantyItem } from '../types/warranty';

const sampleItem: WarrantyItem = {
  id: 'w-1',
  name: 'LG Inverter AC',
  brandModel: 'DualCool 1.5 Ton',
  serialNumber: 'LG998877',
  category: 'Home Appliances',
  owner: 'Parents',
  purchaseDate: '2026-03-10',
  price: 78000,
  durationPreset: '3y',
  expiryDate: '2029-03-10',
  warrantyType: 'Official Brand',
  shopName: 'Butterfly',
  shopLocation: 'Gulshan',
  shopPhone: '01711000000',
  invoiceNumber: 'BF-55',
  notes: 'Compressor 10y',
  serviceLogs: [{ id: 'log-1', date: '2026-09-10', note: 'Gas checkup' }],
  createdAt: '2026-03-10T10:00:00Z',
  updatedAt: '2026-03-10T10:00:00Z',
};

describe('storage backup validation', () => {
  it('round-trips a wrapped JSON backup and collects custom owners', () => {
    const json = createBackupJson([sampleItem], ['Parents', 'Me', 'Parents']);
    const result = parseAndValidateBackup(json);

    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('LG Inverter AC');
    expect(result.items[0].price).toBe(78000);
    expect(result.items[0].serviceLogs).toHaveLength(1);
    expect(result.customOwners).toEqual(['Parents']);
  });

  it('rejects malformed JSON and missing required fields', () => {
    expect(() => parseAndValidateBackup('{bad json')).toThrow(/valid JSON/i);
    expect(() => parseAndValidateBackup(JSON.stringify({ hello: 'world' }))).toThrow(
      /items/i
    );
    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({
          items: [{ name: '', purchaseDate: '2026-01-01', expiryDate: '2027-01-01' }],
        })
      )
    ).toThrow(/missing a product name/i);
    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({
          items: [{ name: 'Bad Date Item', purchaseDate: '2026-02-30', expiryDate: '2027-01-01' }],
        })
      )
    ).toThrow(/invalid purchase date/i);
  });
});

describe('Firestore warranty serialization and normalization', () => {
  it('serializes all fields without undefined values and preserves status', () => {
    const payload = serializeWarrantyForFirestore(sampleItem);

    expect(Object.values(payload).every((value) => value !== undefined)).toBe(true);
    expect('isSample' in payload).toBe(false);
    expect(['active', 'expiring', 'expired']).toContain(payload.status);
    expect(payload.name).toBe('LG Inverter AC');
    expect(payload.owner).toBe('Parents');
    expect(payload.shopPhone).toBe('01711000000');

    const samplePayload = serializeWarrantyForFirestore({
      ...sampleItem,
      isSample: true,
    });
    expect(samplePayload.isSample).toBe(true);
  });

  it('normalizes valid Firestore docs and returns null for malformed docs', () => {
    const payload = serializeWarrantyForFirestore(sampleItem);
    const restored = normalizeWarrantyDoc(payload, 'doc-override');

    expect(restored).not.toBeNull();
    expect(restored?.id).toBe('w-1');
    expect(restored?.serviceLogs).toHaveLength(1);

    const withoutId = { ...payload };
    delete withoutId.id;
    const restoredFallbackId = normalizeWarrantyDoc(withoutId, 'doc-123');
    expect(restoredFallbackId?.id).toBe('doc-123');

    expect(normalizeWarrantyDoc({ name: '' }, 'bad-doc')).toBeNull();
  });
});
