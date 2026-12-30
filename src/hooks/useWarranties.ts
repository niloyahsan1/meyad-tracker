import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_OWNERS,
  type ServiceLogEntry,
  type WarrantyFormValues,
  type WarrantyItem,
} from '../types/warranty';
import { generateId } from '../utils/format';
import { createSampleItems } from '../utils/sampleData';
import {
  loadCustomOwners,
  loadStoredItems,
  normalizeCustomOwners,
  saveCustomOwners,
  saveStoredItems,
} from '../utils/storage';

export function useWarranties() {
  const [initial] = useState(() => loadStoredItems());
  const [items, setItems] = useState<WarrantyItem[]>(initial.items);
  const [customOwners, setCustomOwners] = useState<string[]>(() =>
    loadCustomOwners()
  );
  const [isFirstVisit, setIsFirstVisit] = useState<boolean>(
    !initial.initialized && initial.items.length === 0
  );

  useEffect(() => {
    if (isFirstVisit && items.length === 0) return;
    saveStoredItems(items);
  }, [items, isFirstVisit]);

  useEffect(() => {
    saveCustomOwners(customOwners);
  }, [customOwners]);

  const allOwners = useMemo(
    () => [...DEFAULT_OWNERS, ...customOwners],
    [customOwners]
  );

  const hasSampleItems = useMemo(
    () => items.some((item) => item.isSample),
    [items]
  );

  const ensureOwnerSaved = useCallback((owner: string) => {
    const trimmed = owner.trim();
    if (!trimmed) return;
    setCustomOwners((prev) => normalizeCustomOwners([...prev, trimmed]));
  }, []);

  const addItem = useCallback(
    (values: WarrantyFormValues): WarrantyItem => {
      const nowIso = new Date().toISOString();
      const newItem: WarrantyItem = {
        ...values,
        id: generateId(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setIsFirstVisit(false);
      setItems((prev) => [newItem, ...prev]);
      ensureOwnerSaved(values.owner);
      return newItem;
    },
    [ensureOwnerSaved]
  );

  const updateItem = useCallback(
    (id: string, values: WarrantyFormValues) => {
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                ...values,
                isSample: false,
                updatedAt: nowIso,
              }
            : item
        )
      );
      ensureOwnerSaved(values.owner);
    },
    [ensureOwnerSaved]
  );

  const deleteItem = useCallback((id: string) => {
    setIsFirstVisit(false);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addServiceLog = useCallback(
    (itemId: string, entry: Omit<ServiceLogEntry, 'id'>) => {
      const trimmedNote = entry.note.trim();
      if (!trimmedNote) return;
      const newEntry: ServiceLogEntry = {
        id: generateId(),
        date: entry.date,
        note: trimmedNote,
      };
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                serviceLogs: [newEntry, ...item.serviceLogs],
                updatedAt: nowIso,
              }
            : item
        )
      );
    },
    []
  );

  const deleteServiceLog = useCallback((itemId: string, logId: string) => {
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              serviceLogs: item.serviceLogs.filter((l) => l.id !== logId),
              updatedAt: nowIso,
            }
          : item
      )
    );
  }, []);

  const addCustomOwner = useCallback((name: string): string | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    setCustomOwners((prev) => normalizeCustomOwners([...prev, trimmed]));
    return trimmed;
  }, []);

  const removeCustomOwner = useCallback((name: string) => {
    setCustomOwners((prev) =>
      prev.filter((owner) => owner.toLowerCase() !== name.toLowerCase())
    );
  }, []);

  const loadSamples = useCallback(() => {
    setIsFirstVisit(false);
    const samples = createSampleItems();
    setItems((prev) => {
      const nonSample = prev.filter((i) => !i.isSample);
      return [...samples, ...nonSample];
    });
  }, []);

  const clearSamples = useCallback(() => {
    setIsFirstVisit(false);
    setItems((prev) => prev.filter((i) => !i.isSample));
  }, []);

  const replaceFromBackup = useCallback(
    (nextItems: WarrantyItem[], nextCustomOwners: string[]) => {
      setIsFirstVisit(false);
      setItems(nextItems);
      setCustomOwners(normalizeCustomOwners(nextCustomOwners));
    },
    []
  );

  return {
    items,
    allOwners,
    customOwners,
    isFirstVisit,
    hasSampleItems,
    addItem,
    updateItem,
    deleteItem,
    addServiceLog,
    deleteServiceLog,
    addCustomOwner,
    removeCustomOwner,
    loadSamples,
    clearSamples,
    replaceFromBackup,
  };
}
