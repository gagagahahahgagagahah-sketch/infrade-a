import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
}

export function EmptyState({ icon: Icon, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 opacity-60">
      <Icon className="h-10 w-10 text-slate-500" />
      <p className="text-slate-400 text-sm">{message}</p>
    </div>
  );
}
