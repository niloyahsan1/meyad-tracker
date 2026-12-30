import { useCallback, useRef, useState } from 'react';
import { generateId } from '../utils/format';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = generateId();
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 3200);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  return { toasts, showToast, dismissToast };
}
