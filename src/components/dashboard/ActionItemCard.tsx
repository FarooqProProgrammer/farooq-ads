'use client';

import { AlertCircle, AlertTriangle, DollarSign, Lightbulb, Package, TrendingUp, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ActionItemCardProps {
  type: string;
  title: string;
  description: string;
  onArchive?: () => void;
  index?: number;
}

const typeConfig: Record<string, { icon: LucideIcon; tone: 'signal' | 'primary' | 'muted'; label: string }> = {
  PAUSE_CAMPAIGN: { icon: AlertCircle, tone: 'signal', label: 'Pause Campaign' },
  SCALE_CAMPAIGN: { icon: TrendingUp, tone: 'primary', label: 'Scale Campaign' },
  BUDGET_SHIFT: { icon: DollarSign, tone: 'primary', label: 'Budget Shift' },
  COMPETITOR_PRICE: { icon: AlertTriangle, tone: 'signal', label: 'Price Alert' },
  PROMOTE_ORGANIC: { icon: Lightbulb, tone: 'primary', label: 'Promote Product' },
  CREATE_BUNDLE: { icon: Package, tone: 'muted', label: 'Bundle Opportunity' },
};

const toneClasses = {
  signal: 'border-l-signal',
  primary: 'border-l-primary',
  muted: 'border-l-border',
} as const;

export function ActionItemCard({ type, title, description, onArchive, index = 0 }: ActionItemCardProps) {
  const config = typeConfig[type] ?? typeConfig.PAUSE_CAMPAIGN;
  const Icon = config.icon;

  return (
    <Card
      className={cn('rise flex flex-col gap-3 border-l-4 p-5', toneClasses[config.tone])}
      style={{ '--i': index } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-3">
        <Badge variant="secondary" className="gap-1.5 rounded-sm">
          <Icon className="h-3 w-3" aria-hidden />
          {config.label}
        </Badge>
      </div>
      <h3 className="display text-lg font-medium leading-snug">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
      <div className="mt-auto pt-2">
        <Button variant="outline" size="sm" onClick={onArchive}>
          Archive
        </Button>
      </div>
    </Card>
  );
}
