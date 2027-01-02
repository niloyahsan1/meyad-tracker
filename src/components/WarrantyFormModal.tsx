import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DURATION_PRESETS,
  WARRANTY_CATEGORIES,
  WARRANTY_TYPES,
  type DurationPreset,
  type ServiceLogEntry,
  type WarrantyCategory,
  type WarrantyFormValues,
  type WarrantyItem,
  type WarrantyType,
} from '../types/warranty';
import {
  calculateExpiryDate,
  getTodayDateString,
  isValidDateString,
} from '../utils/dates';
import { formatDisplayDate, generateId } from '../utils/format';
import {
  analyzeReceiptImage,
  isGroqConfigured,
  type ExtractedReceiptData,
} from '../utils/receiptScanner';

interface WarrantyFormModalProps {
  editingItem: WarrantyItem | null;
  owners: string[];
  onSave: (values: WarrantyFormValues, existingId?: string) => Promise<void>;
  onAddOwner: (name: string) => void;
  onClose: () => void;
}

export function WarrantyFormModal({
  editingItem,
  owners,
  onSave,
  onAddOwner,
  onClose,
}: WarrantyFormModalProps) {
  const today = getTodayDateString();

  const [name, setName] = useState(editingItem?.name ?? '');
  const [brandModel, setBrandModel] = useState(editingItem?.brandModel ?? '');
  const [serialNumber, setSerialNumber] = useState(editingItem?.serialNumber ?? '');
  const [category, setCategory] = useState<WarrantyCategory>(
    editingItem?.category ?? 'Electronics'
  );
  const [owner, setOwner] = useState<string>(editingItem?.owner ?? owners[0] ?? 'Me');
  const [purchaseDate, setPurchaseDate] = useState(
    editingItem?.purchaseDate ?? today
  );
  const [priceInput, setPriceInput] = useState(
    editingItem?.price !== null && editingItem?.price !== undefined
      ? String(editingItem.price)
      : ''
  );
  const [durationPreset, setDurationPreset] = useState<DurationPreset>(
    editingItem?.durationPreset ?? '1y'
  );
  const [expiryDate, setExpiryDate] = useState(
    editingItem?.expiryDate ?? calculateExpiryDate(today, '1y')
  );
  const [warrantyType, setWarrantyType] = useState<WarrantyType>(
    editingItem?.warrantyType ?? 'Official Brand'
  );
  const [shopName, setShopName] = useState(editingItem?.shopName ?? '');
  const [shopLocation, setShopLocation] = useState(editingItem?.shopLocation ?? '');
  const [shopPhone, setShopPhone] = useState(editingItem?.shopPhone ?? '');
  const [invoiceNumber, setInvoiceNumber] = useState(editingItem?.invoiceNumber ?? '');
  const [notes, setNotes] = useState(editingItem?.notes ?? '');
  const [serviceLogs, setServiceLogs] = useState<ServiceLogEntry[]>(
    editingItem?.serviceLogs ?? []
  );

  const [newOwnerInput, setNewOwnerInput] = useState('');
  const [showNewOwner, setShowNewOwner] = useState(false);

  const [newLogDate, setNewLogDate] = useState(today);
  const [newLogNote, setNewLogNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (receiptPreviewUrl) {
        URL.revokeObjectURL(receiptPreviewUrl);
      }
    };
  }, [receiptPreviewUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !scanning) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, scanning, onClose]);

  const applyExtractedData = (extracted: ExtractedReceiptData): number => {
    let filledCount = 0;

    if (extracted.name) {
      setName(extracted.name);
      filledCount += 1;
    }
    if (extracted.brandModel) {
      setBrandModel(extracted.brandModel);
      filledCount += 1;
    }
    if (extracted.serialNumber) {
      setSerialNumber(extracted.serialNumber);
      filledCount += 1;
    }
    if (extracted.category) {
      setCategory(extracted.category);
      filledCount += 1;
    }
    if (extracted.price !== undefined) {
      setPriceInput(String(extracted.price));
      filledCount += 1;
    }
    if (extracted.warrantyType) {
      setWarrantyType(extracted.warrantyType);
      filledCount += 1;
    }
    if (extracted.shopName) {
      setShopName(extracted.shopName);
      filledCount += 1;
    }
    if (extracted.shopLocation) {
      setShopLocation(extracted.shopLocation);
      filledCount += 1;
    }
    if (extracted.shopPhone) {
      setShopPhone(extracted.shopPhone);
      filledCount += 1;
    }
    if (extracted.invoiceNumber) {
      setInvoiceNumber(extracted.invoiceNumber);
      filledCount += 1;
    }
    if (extracted.notes) {
      setNotes(extracted.notes);
      filledCount += 1;
    }

    if (extracted.purchaseDate) {
      setPurchaseDate(extracted.purchaseDate);
      filledCount += 1;
    }
    if (extracted.durationPreset) {
      setDurationPreset(extracted.durationPreset);
      filledCount += 1;
    }

    if (extracted.expiryDate) {
      setExpiryDate(extracted.expiryDate);
      filledCount += 1;
    } else if (extracted.purchaseDate) {
      const effectivePreset = extracted.durationPreset ?? durationPreset;
      if (effectivePreset !== 'custom' && isValidDateString(extracted.purchaseDate)) {
        setExpiryDate(calculateExpiryDate(extracted.purchaseDate, effectivePreset));
      }
    } else if (
      extracted.durationPreset &&
      extracted.durationPreset !== 'custom' &&
      isValidDateString(purchaseDate)
    ) {
      setExpiryDate(calculateExpiryDate(purchaseDate, extracted.durationPreset));
    }

    return filledCount;
  };

  const handleReceiptFileSelected = async (file: File) => {
    if (scanning || saving) return;

    setScanError(null);
    setScanSummary(null);
    setError(null);

    const previewUrl = URL.createObjectURL(file);
    setReceiptPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return previewUrl;
    });

    setScanning(true);
    try {
      const extracted = await analyzeReceiptImage(file);
      const filledCount = applyExtractedData(extracted);
      if (filledCount === 0) {
        setScanError(
          'No clear warranty details were found on this photo. Try a closer, well-lit image.'
        );
      } else {
        setScanSummary(
          `Auto-filled ${filledCount} ${
            filledCount === 1 ? 'field' : 'fields'
          } from receipt — review before saving.`
        );
      }
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'Could not analyze receipt right now. Please try again.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleReceiptInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleReceiptFileSelected(file);
    }
  };

  const handlePurchaseDateChange = (nextDate: string) => {
    setPurchaseDate(nextDate);
    if (durationPreset !== 'custom' && isValidDateString(nextDate)) {
      setExpiryDate(calculateExpiryDate(nextDate, durationPreset));
    }
  };

  const handlePresetClick = (preset: DurationPreset) => {
    setDurationPreset(preset);
    if (preset !== 'custom' && isValidDateString(purchaseDate)) {
      setExpiryDate(calculateExpiryDate(purchaseDate, preset));
    }
  };

  const handleExpiryDateChange = (nextExpiry: string) => {
    setExpiryDate(nextExpiry);
    setDurationPreset('custom');
  };

  const handleCreateOwner = () => {
    const trimmed = newOwnerInput.trim();
    if (!trimmed) return;
    onAddOwner(trimmed);
    setOwner(trimmed);
    setNewOwnerInput('');
    setShowNewOwner(false);
  };

  const handleAppendLog = () => {
    const trimmed = newLogNote.trim();
    if (!trimmed) return;
    setServiceLogs((prev) => [
      { id: generateId(), date: newLogDate || today, note: trimmed },
      ...prev,
    ]);
    setNewLogNote('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a product name.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!isValidDateString(purchaseDate)) {
      setError('Please select a valid purchase date.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!isValidDateString(expiryDate)) {
      setError('Please select a valid expiry date.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (expiryDate < purchaseDate) {
      setError('Expiry date cannot be earlier than the purchase date.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    let price: number | null = null;
    if (priceInput.trim() !== '') {
      const parsed = Number(priceInput.replace(/,/g, ''));
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError('Please enter a valid non-negative purchase price.');
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      price = Math.round(parsed);
    }

    // If user typed a service log note without pressing "+ Add", include it automatically
    const finalLogs = [...serviceLogs];
    if (newLogNote.trim()) {
      finalLogs.unshift({
        id: generateId(),
        date: newLogDate || today,
        note: newLogNote.trim(),
      });
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          brandModel: brandModel.trim(),
          serialNumber: serialNumber.trim(),
          category,
          owner: owner.trim() || 'Me',
          purchaseDate,
          price,
          durationPreset,
          expiryDate,
          warrantyType,
          shopName: shopName.trim(),
          shopLocation: shopLocation.trim(),
          shopPhone: shopPhone.trim(),
          invoiceNumber: invoiceNumber.trim(),
          notes: notes.trim(),
          serviceLogs: finalLogs,
        },
        editingItem?.id
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save warranty right now. Your input has been kept — please try again.'
      );
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500 dark:focus:bg-zinc-950';
  const labelClass = 'block text-xs font-medium text-zinc-700 dark:text-zinc-300';

  const ownerChoices = owners.includes(owner) ? owners : [...owners, owner];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-3 backdrop-blur-[2px] animate-fade-in sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="warranty-form-title"
      onClick={() => {
        if (!saving && !scanning) onClose();
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl animate-modal-in dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <h2
              id="warranty-form-title"
              className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
            >
              {editingItem ? 'Edit Warranty' : 'Add Warranty'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Quick 30-second log — synced across your devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || scanning}
            aria-label="Close form"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div ref={scrollContainerRef} className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            {/* AI Receipt Scanner */}
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/25">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleReceiptInputChange}
                className="hidden"
                aria-hidden="true"
              />
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleReceiptInputChange}
                className="hidden"
                aria-hidden="true"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  {receiptPreviewUrl ? (
                    <img
                      src={receiptPreviewUrl}
                      alt="Receipt preview"
                      className="h-10 w-10 shrink-0 rounded-xl border border-emerald-200 object-cover dark:border-emerald-800"
                    />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                      <Sparkles className="h-4 w-4" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Scan Receipt with AI
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {scanning
                        ? 'Analyzing receipt with AI…'
                        : isGroqConfigured
                          ? 'Snap or upload a receipt photo to auto-fill this form.'
                          : 'Add VITE_GROQ_API_KEY to .env to enable AI receipt scanning.'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={!isGroqConfigured || scanning || saving}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {scanning ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                    <span>{scanning ? 'Scanning…' : 'Take Photo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    disabled={!isGroqConfigured || scanning || saving}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                  </button>
                </div>
              </div>

              {scanSummary && (
                <div
                  role="status"
                  className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-emerald-100/70 px-2.5 py-2 text-[11px] font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{scanSummary}</span>
                </div>
              )}

              {scanError && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] font-medium text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {scanError}
                </div>
              )}
            </div>

            {/* 1. Product Details */}
            <fieldset className="space-y-3.5">
              <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Product Details
              </legend>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="wf-name" className={labelClass}>
                    Product Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="wf-name"
                    type="text"
                    required
                    autoFocus={!editingItem}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. MacBook Air M3, Walton Refrigerator"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wf-brand" className={labelClass}>
                    Brand / Model
                  </label>
                  <input
                    id="wf-brand"
                    type="text"
                    value={brandModel}
                    onChange={(e) => setBrandModel(e.target.value)}
                    placeholder="e.g. Samsung CU7700"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wf-serial" className={labelClass}>
                    Serial Number / IMEI
                  </label>
                  <input
                    id="wf-serial"
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. C02YM4K8Q6L7"
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>

                <div>
                  <label htmlFor="wf-category" className={labelClass}>
                    Category
                  </label>
                  <select
                    id="wf-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as WarrantyCategory)}
                    className={inputClass}
                  >
                    {WARRANTY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="wf-owner" className={labelClass}>
                      Owner
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowNewOwner((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      <UserPlus className="h-3 w-3" />
                      {showNewOwner ? 'Cancel' : 'New member'}
                    </button>
                  </div>
                  {showNewOwner ? (
                    <div className="mt-1 flex gap-1.5">
                      <input
                        type="text"
                        value={newOwnerInput}
                        onChange={(e) => setNewOwnerInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateOwner();
                          }
                        }}
                        placeholder="e.g. Dad, Sister"
                        className="h-10 flex-1 rounded-xl border border-emerald-400 bg-white px-3 text-sm text-zinc-900 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100"
                        maxLength={24}
                      />
                      <button
                        type="button"
                        onClick={handleCreateOwner}
                        className="h-10 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select
                      id="wf-owner"
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                      className={inputClass}
                    >
                      {ownerChoices.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </fieldset>

            {/* 2. Purchase & Coverage */}
            <fieldset className="space-y-3.5 border-t border-zinc-100 pt-5 dark:border-zinc-800/80">
              <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Purchase &amp; Coverage
              </legend>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="wf-purchase" className={labelClass}>
                    Purchase Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="wf-purchase"
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => handlePurchaseDateChange(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wf-price" className={labelClass}>
                    Purchase Price (৳ BDT)
                  </label>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                      ৳
                    </span>
                    <input
                      id="wf-price"
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value)}
                      placeholder="0"
                      className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 pr-3 pl-8 text-sm text-zinc-900 tabular-nums placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              </div>

              {/* Duration Quick Buttons */}
              <div>
                <span className={labelClass}>Warranty Duration</span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                  {DURATION_PRESETS.map((preset) => {
                    const active = durationPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handlePresetClick(preset.id)}
                        className={`h-9 rounded-lg border text-xs font-semibold transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-600'
                        }`}
                      >
                        {preset.label === 'Custom' ? 'Custom' : preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="wf-expiry" className={labelClass}>
                    Expiry Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="wf-expiry"
                    type="date"
                    required
                    value={expiryDate}
                    onChange={(e) => handleExpiryDateChange(e.target.value)}
                    className={inputClass}
                  />
                  {isValidDateString(expiryDate) && (
                    <p className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Covers until {formatDisplayDate(expiryDate)}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="wf-type" className={labelClass}>
                    Warranty Type
                  </label>
                  <select
                    id="wf-type"
                    value={warrantyType}
                    onChange={(e) => setWarrantyType(e.target.value as WarrantyType)}
                    className={inputClass}
                  >
                    {WARRANTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>

            {/* 3. Seller / Service Info */}
            <fieldset className="space-y-3.5 border-t border-zinc-100 pt-5 dark:border-zinc-800/80">
              <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Seller / Service Info
              </legend>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="wf-shop" className={labelClass}>
                    Shop Name
                  </label>
                  <input
                    id="wf-shop"
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Star Tech, Ryans, Best Electronics"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wf-phone" className={labelClass}>
                    Phone Number
                  </label>
                  <input
                    id="wf-phone"
                    type="tel"
                    value={shopPhone}
                    onChange={(e) => setShopPhone(e.target.value)}
                    placeholder="e.g. +880 17XX-XXXXXX"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wf-location" className={labelClass}>
                    Branch / Location
                  </label>
                  <input
                    id="wf-location"
                    type="text"
                    value={shopLocation}
                    onChange={(e) => setShopLocation(e.target.value)}
                    placeholder="e.g. IDB Bhaban, Dhanmondi"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="wf-invoice" className={labelClass}>
                    Invoice / Memo Number
                  </label>
                  <input
                    id="wf-invoice"
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="e.g. INV-2026-4819"
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>
              </div>
            </fieldset>

            {/* 4. Notes & Service Log */}
            <fieldset className="space-y-3.5 border-t border-zinc-100 pt-5 dark:border-zinc-800/80">
              <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Notes &amp; Service Log
              </legend>

              <div>
                <label htmlFor="wf-notes" className={labelClass}>
                  General Notes
                </label>
                <textarea
                  id="wf-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Coverage terms, box storage location, accessories excluded..."
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <span className={labelClass}>Service Log Entries</span>
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="date"
                    value={newLogDate}
                    onChange={(e) => setNewLogDate(e.target.value)}
                    aria-label="New service log date"
                    className="h-9 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-800 focus:border-emerald-500 focus:outline-none sm:w-36 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                  />
                  <input
                    type="text"
                    value={newLogNote}
                    onChange={(e) => setNewLogNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAppendLog();
                      }
                    }}
                    placeholder="e.g. Sent for servicing, ticket #4412"
                    className="h-9 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={handleAppendLog}
                    disabled={!newLogNote.trim()}
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Log</span>
                  </button>
                </div>

                {serviceLogs.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5">
                    {serviceLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-start justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-950/70"
                      >
                        <div>
                          <span className="font-mono font-medium text-zinc-500 dark:text-zinc-400">
                            {log.date}:
                          </span>{' '}
                          <span className="text-zinc-800 dark:text-zinc-200">
                            {log.note}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setServiceLogs((prev) =>
                              prev.filter((l) => l.id !== log.id)
                            )
                          }
                          aria-label="Remove log entry"
                          className="text-zinc-400 hover:text-rose-500"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </fieldset>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-200 bg-zinc-50/80 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-950/50">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || scanning}
              className="inline-flex h-10 items-center rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || scanning}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {saving
                  ? 'Saving…'
                  : editingItem
                    ? 'Save Changes'
                    : 'Save Warranty'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
