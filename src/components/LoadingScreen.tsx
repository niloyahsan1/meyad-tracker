import { Loader2 } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = 'Loading Meyad…' }: LoadingScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="flex flex-col items-center gap-3.5 animate-fade-in">
        <img
          src="./logo.svg"
          alt="Meyad"
          width={44}
          height={44}
          className="h-11 w-11 rounded-2xl dark:invert"
        />
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
