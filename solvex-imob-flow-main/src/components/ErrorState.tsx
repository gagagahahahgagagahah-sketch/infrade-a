import { AlertCircle } from 'lucide-react';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <AlertCircle className="h-10 w-10 text-red-400" />
      <p className="text-red-400">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="text-violet-400 text-sm hover:underline">
          Tentar novamente
        </button>
      )}
    </div>
  );
}
