import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface KpiCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  description?: string;
  index?: number;
}

export function KpiCard({ title, value, icon: Icon, description, index = 0 }: KpiCardProps) {
  return (
    <Card className="rise p-5" style={{ '--i': index } as React.CSSProperties}>
      <div className="flex items-center justify-between">
        <p className="eyebrow">{title}</p>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
      </div>
      <p className="display num mt-3 text-4xl font-medium leading-none">{value}</p>
      {description && <p className="mt-2 text-xs text-muted-foreground">{description}</p>}
    </Card>
  );
}
