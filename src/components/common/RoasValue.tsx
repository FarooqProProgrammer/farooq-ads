import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

/** ROAS with an arrow so the signal is never colour-only: >=3 strong, >=1 holding, <1 losing money. */
export function RoasValue({ value, className }: { value: number; className?: string }) {
  const tone = value >= 3 ? 'text-primary' : value >= 1 ? 'text-muted-foreground' : 'text-signal';
  const Icon = value >= 3 ? ArrowUpRight : value >= 1 ? Minus : ArrowDownRight;
  return (
    <span className={cn('num inline-flex items-center gap-1 font-semibold', tone, className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {value.toFixed(2)}x
    </span>
  );
}
