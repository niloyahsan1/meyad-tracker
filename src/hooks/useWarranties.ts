import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type FirestoreError,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  DEFAULT_OWNERS,
  type ServiceLogEntry,
  type WarrantyFormValues,
  type WarrantyItem,
} from '../types/warranty';
import { generateId } from '../utils/format';
import { createSampleItems } from '../utils/sampleData';
import {
  clearLegacyLocalCache,
  normalizeCustomOwners,
  normalizeWarrantyDoc,
  serializeWarrantyForFirestore,
} from '../utils/storage';

const WRITE_TIMEOUT_MS = 15000;
const BATCH_CHUNK_SIZE = 450;

function formatFirestoreError(err: unknown, fallback: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as FirestoreError).code)
      : '';

  switch (code) {
    case 'permission-denied':
      return 'Permission denied by Firestore security rules. Ensure authenticated users can access users/{uid}/warranties.';
    case 'unavailable':
      return 'Firestore is currently unreachable. Check your internet connection and try again.';
    case 'deadline-exceeded':
      return 'The request timed out. Please check your connection and try again.';
    case 'unauthenticated':
      return 'Your session expired. Please sign in again.';
    case 'failed-precondition':
      return 'Firestore is not ready yet. Verify Cloud Firestore is created in your Firebase Console.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return fallback;
  }
}

function assertOnline(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'You appear to be offline. Your changes were not saved — reconnect and try again.'
    );
  }
}

async function withWriteTimeout<T>(promise: Promise<T>): Promise<T> {
  assertOnline();
  let timerId: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(
        new Error(
          'Request timed out while syncing with the cloud. Check your internet connection and try again.'
        )
      );
    }, WRITE_TIMEOUT_MS);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  }
}

export function useWarranties(uid: string | null) {
  const [items, setItems] = useState<WarrantyItem[]>([]);
  const [sessionOwners, setSessionOwners] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(uid));
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!uid || !db) {
      setItems([]);
      setSessionOwners([]);
      setLoading(false);
      setError(null);
      return;
    }

    // Ensure stale browser localStorage cache never conflicts with live cloud data
    clearLegacyLocalCache();

    setLoading(true);
    setError(null);

    const warrantiesRef = collection(db, 'users', uid, 'warranties');
    const unsubscribe = onSnapshot(
      warrantiesRef,
      (snapshot) => {
        const nextItems: WarrantyItem[] = [];
        snapshot.forEach((docSnap) => {
          const normalized = normalizeWarrantyDoc(
            { ...docSnap.data(), id: docSnap.id },
            docSnap.id
          );
          if (normalized) {
            nextItems.push(normalized);
          }
        });

        nextItems.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setItems(nextItems);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(
          formatFirestoreError(
            err,
            'Could not sync your warranties from the cloud.'
          )
        );
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid, retryCount]);

  const retrySync = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  const customOwners = useMemo(
    () =>
      normalizeCustomOwners([
        ...items.map((item) => item.owner),
        ...sessionOwners,
      ]),
    [items, sessionOwners]
  );

  const allOwners = useMemo(
    () => [...DEFAULT_OWNERS, ...customOwners],
    [customOwners]
  );

  const hasSampleItems = useMemo(
    () => items.some((item) => item.isSample),
    [items]
  );

  const requireContext = useCallback(() => {
    if (!uid || !db) {
      throw new Error('You must be signed in to modify warranties.');
    }
    return { userId: uid, firestore: db };
  }, [uid]);

  const addCustomOwner = useCallback((name: string): string | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    setSessionOwners((prev) => normalizeCustomOwners([...prev, trimmed]));
    return trimmed;
  }, []);

  const addItem = useCallback(
    async (values: WarrantyFormValues): Promise<WarrantyItem> => {
      const { userId, firestore } = requireContext();
      const nowIso = new Date().toISOString();
      const newItem: WarrantyItem = {
        ...values,
        id: generateId(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      try {
        const docRef = doc(firestore, 'users', userId, 'warranties', newItem.id);
        await withWriteTimeout(
          setDoc(docRef, serializeWarrantyForFirestore(newItem))
        );
        addCustomOwner(values.owner);
        return newItem;
      } catch (err) {
        throw new Error(
          formatFirestoreError(err, 'Failed to save warranty. Please try again.')
        );
      }
    },
    [requireContext, addCustomOwner]
  );

  const updateItem = useCallback(
    async (id: string, values: WarrantyFormValues): Promise<void> => {
      const { userId, firestore } = requireContext();
      const existing = items.find((item) => item.id === id);
      const nowIso = new Date().toISOString();
      const updatedItem: WarrantyItem = {
        ...values,
        id,
        isSample: undefined,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      try {
        const docRef = doc(firestore, 'users', userId, 'warranties', id);
        await withWriteTimeout(
          setDoc(docRef, serializeWarrantyForFirestore(updatedItem))
        );
        addCustomOwner(values.owner);
      } catch (err) {
        throw new Error(
          formatFirestoreError(err, 'Failed to update warranty. Please try again.')
        );
      }
    },
    [requireContext, items, addCustomOwner]
  );

  const deleteItem = useCallback(
    async (id: string): Promise<void> => {
      const { userId, firestore } = requireContext();
      try {
        const docRef = doc(firestore, 'users', userId, 'warranties', id);
        await withWriteTimeout(deleteDoc(docRef));
      } catch (err) {
        throw new Error(
          formatFirestoreError(err, 'Failed to delete warranty. Please try again.')
        );
      }
    },
    [requireContext]
  );

  const addServiceLog = useCallback(
    async (itemId: string, entry: Omit<ServiceLogEntry, 'id'>): Promise<void> => {
      const trimmedNote = entry.note.trim();
      if (!trimmedNote) return;

      const { userId, firestore } = requireContext();
      const existing = items.find((item) => item.id === itemId);
      if (!existing) {
        throw new Error('Warranty item no longer exists.');
      }

      const newEntry: ServiceLogEntry = {
        id: generateId(),
        date: entry.date,
        note: trimmedNote,
      };
      const nowIso = new Date().toISOString();

      try {
        const docRef = doc(firestore, 'users', userId, 'warranties', itemId);
        await withWriteTimeout(
          updateDoc(docRef, {
            serviceLogs: [newEntry, ...existing.serviceLogs],
            updatedAt: nowIso,
          })
        );
      } catch (err) {
        throw new Error(
          formatFirestoreError(err, 'Failed to add service log. Please try again.')
        );
      }
    },
    [requireContext, items]
  );

  const deleteServiceLog = useCallback(
    async (itemId: string, logId: string): Promise<void> => {
      const { userId, firestore } = requireContext();
      const existing = items.find((item) => item.id === itemId);
      if (!existing) return;

      const nowIso = new Date().toISOString();
      const nextLogs = existing.serviceLogs.filter((l) => l.id !== logId);

      try {
        const docRef = doc(firestore, 'users', userId, 'warranties', itemId);
        await withWriteTimeout(
          updateDoc(docRef, {
            serviceLogs: nextLogs,
            updatedAt: nowIso,
          })
        );
      } catch (err) {
        throw new Error(
          formatFirestoreError(
            err,
            'Failed to remove service log. Please try again.'
          )
        );
      }
    },
    [requireContext, items]
  );

  const loadSamples = useCallback(async (): Promise<void> => {
    const { userId, firestore } = requireContext();
    const samples = createSampleItems();

    try {
      const batch = writeBatch(firestore);
      for (const sample of samples) {
        const docRef = doc(firestore, 'users', userId, 'warranties', sample.id);
        batch.set(docRef, serializeWarrantyForFirestore(sample));
      }
      await withWriteTimeout(batch.commit());
    } catch (err) {
      throw new Error(
        formatFirestoreError(
          err,
          'Failed to load sample warranties. Please try again.'
        )
      );
    }
  }, [requireContext]);

  const clearSamples = useCallback(async (): Promise<void> => {
    const { userId, firestore } = requireContext();
    const sampleItems = items.filter((item) => item.isSample);
    if (sampleItems.length === 0) return;

    try {
      for (let i = 0; i < sampleItems.length; i += BATCH_CHUNK_SIZE) {
        const batch = writeBatch(firestore);
        const chunk = sampleItems.slice(i, i + BATCH_CHUNK_SIZE);
        for (const item of chunk) {
          batch.delete(doc(firestore, 'users', userId, 'warranties', item.id));
        }
        await withWriteTimeout(batch.commit());
      }
    } catch (err) {
      throw new Error(
        formatFirestoreError(
          err,
          'Failed to clear sample items. Please try again.'
        )
      );
    }
  }, [requireContext, items]);

  const replaceFromBackup = useCallback(
    async (
      nextItems: WarrantyItem[],
      nextCustomOwners: string[]
    ): Promise<void> => {
      const { userId, firestore } = requireContext();

      const nextIds = new Set(nextItems.map((item) => item.id));
      const idsToDelete = items
        .map((item) => item.id)
        .filter((id) => !nextIds.has(id));

      type BatchOp =
        | { type: 'delete'; id: string }
        | { type: 'set'; item: WarrantyItem };

      const ops: BatchOp[] = [
        ...idsToDelete.map((id): BatchOp => ({ type: 'delete', id })),
        ...nextItems.map((item): BatchOp => ({ type: 'set', item })),
      ];

      try {
        for (let i = 0; i < ops.length; i += BATCH_CHUNK_SIZE) {
          const batch = writeBatch(firestore);
          const chunk = ops.slice(i, i + BATCH_CHUNK_SIZE);
          for (const op of chunk) {
            if (op.type === 'delete') {
              batch.delete(doc(firestore, 'users', userId, 'warranties', op.id));
            } else {
              batch.set(
                doc(firestore, 'users', userId, 'warranties', op.item.id),
                serializeWarrantyForFirestore(op.item)
              );
            }
          }
          await withWriteTimeout(batch.commit());
        }
        setSessionOwners(normalizeCustomOwners(nextCustomOwners));
      } catch (err) {
        throw new Error(
          formatFirestoreError(
            err,
            'Failed to import backup into the cloud. Please try again.'
          )
        );
      }
    },
    [requireContext, items]
  );

  return {
    items,
    allOwners,
    customOwners,
    loading,
    error,
    hasSampleItems,
    retrySync,
    addItem,
    updateItem,
    deleteItem,
    addServiceLog,
    deleteServiceLog,
    addCustomOwner,
    loadSamples,
    clearSamples,
    replaceFromBackup,
  };
}
