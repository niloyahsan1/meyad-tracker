import { useState } from 'react';
import { Plus, UserPlus, X } from 'lucide-react';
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

interface WarrantyFormModalProps {
  editingItem: WarrantyItem | null;
  owners: string[];
  onSave: (values: WarrantyFormValues, existingId?: string) => void;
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a product name.');
      return;
    }
    if (!isValidDateString(purchaseDate)) {
      setError('Please select a valid purchase date.');
      return;
    }
    if (!isValidDateString(expiryDate)) {
      setError('Please select a valid expiry date.');
      return;
    }
    if (expiryDate < purchaseDate) {
      setError('Expiry date cannot be earlier than the purchase date.');
      return;
    }

    let price: number | null = null;
    if (priceInput.trim() !== '') {
      const parsed = Number(priceInput.replace(/,/g, ''));
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError('Please enter a valid non-negative purchase price.');
        return;
      }
      price = Math.round(parsed);
    }

    const finalLogs = [...serviceLogs];
    if (newLogNote.trim()) {
      finalLogs.unshift({
        id: generateId(),
        date: newLogDate || today,
        note: newLogNote.trim(),
      });
    }

    setError(null);
    onSave(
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
  };

  const inputClass =
    'mt-1 h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-neutral-500';
  const labelClass = 'block text-xs font-medium text-neutral-700 dark:text-neutral-300';

  const ownerChoices = owners.includes(owner) ? owners : [...owners, owner];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-3 animate-fade-in sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="warranty-form-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white animate-modal-in dark:border-neutral-800 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5 dark:border-neutral-800">
          <div>
            <h2
              id="warranty-form-title"
              className="text-base font-semibold tracking-tight text-neutral-900 dark:text-neutral-100"
            >
              {editingItem ? 'Edit Warranty' : 'Add Warranty'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Stored locally in this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            {/* 1. Product Details */}
            <fieldset className="space-y-3">
              <legend className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Product Details
              </legend>

              <div className="grid gap-3 sm:grid-cols-2">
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
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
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
                        className="h-9 flex-1 rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-neutral-500 focus:outline-none dark:border-neutral-600 dark:bg-neutral-950 dark:text-neutral-100"
                        maxLength={24}
                      />
                      <button
                        type="button"
                        onClick={handleCreateOwner}
                        className="h-9 rounded-md bg-neutral-900 px-3 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950"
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
            <fieldset className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <legend className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Purchase &amp; Coverage
              </legend>

              <div className="grid gap-3 sm:grid-cols-2">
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
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-neutral-400">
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
                      className="h-9 w-full rounded-md border border-neutral-200 bg-white pr-3 pl-7 text-sm text-neutral-900 tabular-nums placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500"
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
                        className={`h-8 rounded-md border text-xs font-medium transition-colors ${
                          active
                            ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-neutral-500'
                        }`}
                      >
                        {preset.label === 'Custom' ? 'Custom' : preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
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
                    <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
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
            <fieldset className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <legend className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Seller / Service Info
              </legend>

              <div className="grid gap-3 sm:grid-cols-2">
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
            <fieldset className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <legend className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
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
                  className="mt-1 w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:placeholder:text-neutral-500"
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
                    className="h-8 rounded-md border border-neutral-200 bg-white px-2 text-xs text-neutral-800 focus:border-neutral-400 focus:outline-none sm:w-36 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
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
                    className="h-8 flex-1 rounded-md border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                  />
                  <button
                    type="button"
                    onClick={handleAppendLog}
                    disabled={!newLogNote.trim()}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Log</span>
                  </button>
                </div>

                {serviceLogs.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {serviceLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-start justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-800 dark:bg-neutral-950"
                      >
                        <div>
                          <span className="font-mono text-neutral-500 dark:text-neutral-400">
                            {log.date}:
                          </span>{' '}
                          <span className="text-neutral-800 dark:text-neutral-200">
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
                          className="text-neutral-400 hover:text-rose-600"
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
          <div className="flex items-center justify-end gap-2 border-t border-neutral-200 bg-neutral-50 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-950">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-md border border-neutral-200 bg-white px-3.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-md bg-neutral-900 px-4 text-xs font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {editingItem ? 'Save Changes' : 'Save Warranty'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
