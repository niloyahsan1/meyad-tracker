import { describe, expect, it } from 'vitest';
import { createBackupJson, parseAndValidateBackup } from './storage';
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
