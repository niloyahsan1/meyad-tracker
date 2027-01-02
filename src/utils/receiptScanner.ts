import {
  DURATION_PRESETS,
  WARRANTY_CATEGORIES,
  WARRANTY_TYPES,
  type DurationPreset,
  type WarrantyCategory,
  type WarrantyType,
} from '../types/warranty';
import { calculateExpiryDate, isValidDateString } from './dates';

export interface ExtractedReceiptData {
  name?: string;
  brandModel?: string;
  serialNumber?: string;
  category?: WarrantyCategory;
  purchaseDate?: string;
  price?: number;
  durationPreset?: DurationPreset;
  expiryDate?: string;
  warrantyType?: WarrantyType;
  shopName?: string;
  shopLocation?: string;
  shopPhone?: string;
  invoiceNumber?: string;
  notes?: string;
}

const DEFAULT_GROQ_MODEL = 'qwen/qwen3.8-27b';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_IMAGE_SIDE_PX = 1600;
const TARGET_MAX_DATA_URL_BYTES = 2_800_000;
const REQUEST_TIMEOUT_MS = 30_000;

function getGroqApiKey(): string {
  const key = import.meta.env.VITE_GROQ_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

function getGroqModel(): string {
  const model = import.meta.env.VITE_GROQ_VISION_MODEL;
  return typeof model === 'string' && model.trim()
    ? model.trim()
    : DEFAULT_GROQ_MODEL;
}

export const isGroqConfigured = getGroqApiKey().length > 0;

function cleanString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'n/a') {
    return undefined;
  }
  return trimmed;
}

function parsePrice(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined;
  }
  if (typeof value !== 'string') return undefined;
  const cleaned = value.replace(/[৳,$\s]|BDT|Tk\.?|taka/gi, '').trim();
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : undefined;
}

function stripCodeFences(raw: string): string {
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = withoutThink.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : withoutThink;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

export function parseReceiptAiResponse(rawContent: string): ExtractedReceiptData {
  const cleaned = stripCodeFences(rawContent);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      'AI returned an unreadable response. Please try again with a clearer photo of the receipt.'
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AI response did not contain receipt details.');
  }

  const obj = parsed as Record<string, unknown>;
  const result: ExtractedReceiptData = {};

  const name = cleanString(obj.name);
  if (name) result.name = name;

  const brandModel = cleanString(obj.brandModel);
  if (brandModel) result.brandModel = brandModel;

  const serialNumber = cleanString(obj.serialNumber);
  if (serialNumber) result.serialNumber = serialNumber;

  const categoryRaw = cleanString(obj.category);
  if (
    categoryRaw &&
    WARRANTY_CATEGORIES.includes(categoryRaw as WarrantyCategory)
  ) {
    result.category = categoryRaw as WarrantyCategory;
  }

  const purchaseDateRaw = cleanString(obj.purchaseDate);
  if (purchaseDateRaw && isValidDateString(purchaseDateRaw)) {
    result.purchaseDate = purchaseDateRaw;
  }

  const price = parsePrice(obj.price);
  if (price !== undefined) {
    result.price = price;
  }

  const presetRaw = cleanString(obj.durationPreset);
  if (presetRaw && DURATION_PRESETS.some((p) => p.id === presetRaw)) {
    result.durationPreset = presetRaw as DurationPreset;
  }

  const expiryDateRaw = cleanString(obj.expiryDate);
  if (expiryDateRaw && isValidDateString(expiryDateRaw)) {
    result.expiryDate = expiryDateRaw;
  }

  // If AI found purchaseDate + non-custom durationPreset without an explicit expiryDate, compute it
  if (
    result.purchaseDate &&
    result.durationPreset &&
    result.durationPreset !== 'custom' &&
    !result.expiryDate
  ) {
    result.expiryDate = calculateExpiryDate(
      result.purchaseDate,
      result.durationPreset
    );
  }

  const warrantyTypeRaw = cleanString(obj.warrantyType);
  if (
    warrantyTypeRaw &&
    WARRANTY_TYPES.includes(warrantyTypeRaw as WarrantyType)
  ) {
    result.warrantyType = warrantyTypeRaw as WarrantyType;
  }

  const shopName = cleanString(obj.shopName);
  if (shopName) result.shopName = shopName;

  const shopLocation = cleanString(obj.shopLocation);
  if (shopLocation) result.shopLocation = shopLocation;

  const shopPhone = cleanString(obj.shopPhone);
  if (shopPhone) result.shopPhone = shopPhone;

  const invoiceNumber = cleanString(obj.invoiceNumber);
  if (invoiceNumber) result.invoiceNumber = invoiceNumber;

  const notes = cleanString(obj.notes);
  if (notes) result.notes = notes;

  return result;
}

function loadImageElement(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file).then((bitmap) => ({
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close(),
    }));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, or WebP).');
  }

  const loaded = await loadImageElement(file);
  try {
    const longestSide = Math.max(loaded.width, loaded.height);
    const scale =
      longestSide > MAX_IMAGE_SIDE_PX ? MAX_IMAGE_SIDE_PX / longestSide : 1;
    const width = Math.max(1, Math.round(loaded.width * scale));
    const height = Math.max(1, Math.round(loaded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to process the image in this browser.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(loaded.source, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > TARGET_MAX_DATA_URL_BYTES) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    }
    return dataUrl;
  } finally {
    loaded.cleanup();
  }
}

const SYSTEM_PROMPT = `You extract product warranty and money receipt details from photos (including Bangladeshi/South Asian invoices and receipts).
Return ONLY a valid JSON object matching this exact schema. Use null for any field not clearly visible in the image. Do NOT guess values that are not supported by the receipt.

{
  "name": "main product name (concise, e.g. 'MacBook Air M3', 'Walton Refrigerator')",
  "brandModel": "brand and/or model number if shown",
  "serialNumber": "serial number, S/N, or IMEI if shown",
  "category": "one of: 'Electronics', 'Home Appliances', 'Accessories', 'Furniture', 'Other'",
  "purchaseDate": "YYYY-MM-DD",
  "price": 0,
  "durationPreset": "one of: '6m', '1y', '2y', '3y', '5y', 'custom' (only if warranty duration is mentioned)",
  "expiryDate": "YYYY-MM-DD (only if explicitly shown on the receipt)",
  "warrantyType": "one of: 'Official Brand', 'Shop / Replacement', 'Parts Only', 'Service Warranty' (only if clear)",
  "shopName": "store or vendor name",
  "shopLocation": "branch or address",
  "shopPhone": "shop phone/hotline number",
  "invoiceNumber": "invoice, memo, bill, or receipt number",
  "notes": "brief warranty terms or extra item summary if multiple items exist"
}

Rules:
- price must be a plain non-negative number (grand total or item price in BDT/৳ if multiple).
- Convert dates like 15/03/2026 or 15-Mar-2026 to YYYY-MM-DD.
- If multiple items appear, put the primary/most expensive warranted product in name and mention the others in notes.`;

export async function analyzeReceiptImage(
  file: File
): Promise<ExtractedReceiptData> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error(
      'Groq API key is missing. Add VITE_GROQ_API_KEY to your .env file to enable AI receipt scanning.'
    );
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'You appear to be offline. Connect to the internet to scan receipts with AI.'
    );
  }

  const imageDataUrl = await compressImageToDataUrl(file);
  const model = getGroqModel();

  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  try {
    const response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_completion_tokens: 1024,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analyze this money receipt / warranty invoice and extract the fields as JSON.',
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageDataUrl,
                },
              },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error(
          'Invalid Groq API key. Please check VITE_GROQ_API_KEY in your .env file.'
        );
      }
      if (response.status === 429) {
        throw new Error(
          'Groq rate limit reached. Please wait a few seconds and try again.'
        );
      }
      if (response.status === 413) {
        throw new Error(
          'Receipt image is too large. Please try cropping or taking a closer photo.'
        );
      }
      let message = `AI request failed (HTTP ${response.status}).`;
      try {
        const errBody = await response.json();
        if (errBody?.error?.message) {
          message = String(errBody.error.message);
        }
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(message);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new Error(
        'AI could not extract text from this image. Please try a clearer photo.'
      );
    }

    return parseReceiptAiResponse(content);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'Receipt scan timed out. Please check your connection and try again.'
      );
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Failed to analyze receipt image. Please try again.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}
