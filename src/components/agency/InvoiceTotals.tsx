import type { Invoice } from '@/lib/types';
import { cn, formatMoney } from '@/lib/utils';

export function InvoiceTotals({ totals, currency, taxPercent }: { totals: Invoice['totals']; currency: string; taxPercent: number }) {
  const rows: [string, number, boolean][] = [
    ['Subtotal', totals.subtotal, true],
    ['Discount', -totals.discount, totals.discount > 0],
    [`Tax (${taxPercent}%)`, totals.tax, totals.tax > 0],
    ['Total', totals.total, true],
    ['Paid', totals.paid, totals.paid > 0],
    ['Balance due', totals.balance, totals.paid > 0],
  ];
  return (
    <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
      {rows
        .filter(([, , show]) => show)
        .map(([label, amount]) => (
          <div key={label} className={cn('flex justify-between gap-4', (label === 'Total' || label === 'Balance due') && 'border-t pt-2 text-base font-semibold')}>
            <dt>{label}</dt>
            <dd className="num">{formatMoney(amount, currency)}</dd>
          </div>
        ))}
    </dl>
  );
}
