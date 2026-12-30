import { X } from 'lucide-react';
import type { ToastItem } from '../hooks/useToast';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[70] flex w-[calc(100%-2rem)] max-w-xs flex-col gap-2"
    >
      {toasts.map((toast) => {
        const dotClass =
          toast.tone === 'error'
            ? 'bg-rose-500'
            : toast.tone === 'info'
              ? 'bg-neutral-400'
              : 'bg-emerald-600 dark:bg-emerald-500';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-800 shadow-sm animate-modal-in dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
