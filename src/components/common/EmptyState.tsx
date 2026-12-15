import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rise flex flex-col items-center gap-3 rounded-md border border-dashed bg-card/60 px-6 py-14 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="display text-lg font-medium">{title}</p>
        {description && <p className="mx-auto max-w-[44ch] text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
