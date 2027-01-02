import { describe, expect, it } from 'vitest';
import { parseReceiptAiResponse } from './receiptScanner';

describe('receiptScanner parseReceiptAiResponse', () => {
  it('parses valid receipt JSON and auto-calculates expiryDate from durationPreset', () => {
    const raw = JSON.stringify({
      name: 'Samsung Smart TV 43"',
      brandModel: 'CU7700',
      serialNumber: 'SN-123456',
      category: 'Home Appliances',
      purchaseDate: '2026-05-10',
      price: 54500,
      durationPreset: '2y',
      expiryDate: null,
      warrantyType: 'Official Brand',
      shopName: 'Best Electronics',
      shopLocation: 'Dhanmondi',
      shopPhone: '+880 1755-667788',
      invoiceNumber: 'BE-2026-99',
      notes: '2-year panel and service coverage',
    });

    const result = parseReceiptAiResponse(raw);
    expect(result).toEqual({
      name: 'Samsung Smart TV 43"',
      brandModel: 'CU7700',
      serialNumber: 'SN-123456',
      category: 'Home Appliances',
      purchaseDate: '2026-05-10',
      price: 54500,
      durationPreset: '2y',
      expiryDate: '2028-05-10',
      warrantyType: 'Official Brand',
      shopName: 'Best Electronics',
      shopLocation: 'Dhanmondi',
      shopPhone: '+880 1755-667788',
      invoiceNumber: 'BE-2026-99',
      notes: '2-year panel and service coverage',
    });
  });

  it('handles markdown-fenced JSON, formatted BDT prices, and ignores invalid fields', () => {
    const raw = `\`\`\`json
    {
      "name": "Logitech MX Master 3S",
      "category": "InvalidCategory",
      "purchaseDate": "2026-02-30",
      "price": "৳ 12,500",
      "shopName": "Star Tech",
      "notes": "n/a"
    }
    \`\`\``;

    const result = parseReceiptAiResponse(raw);
    expect(result).toEqual({
      name: 'Logitech MX Master 3S',
      price: 12500,
      shopName: 'Star Tech',
    });
  });

  it('strips <think> reasoning blocks before parsing JSON', () => {
    const raw = `<think>
    Checking receipt total and shop name...
    </think>
    {"name":"Walton Fridge","price":42000,"shopName":"Walton Plaza"}`;

    const result = parseReceiptAiResponse(raw);
    expect(result).toEqual({
      name: 'Walton Fridge',
      price: 42000,
      shopName: 'Walton Plaza',
    });
  });

  it('throws a friendly error for malformed JSON', () => {
    expect(() => parseReceiptAiResponse('not valid json {')).toThrow(
      /unreadable response/i
    );
  });
});
