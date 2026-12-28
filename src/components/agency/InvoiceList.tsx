import Link from 'next/link';
import { InvoiceStatusBadge } from '@/components/agency/InvoiceStatusBadge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import type { Invoice } from '@/lib/types';
import { formatDate, formatMoney } from '@/lib/utils';

export function InvoiceList({ title, invoices }: { title: string; invoices: Invoice[] }) {
  return (
    <Card className="rise overflow-hidden">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle className="display text-lg font-medium">{title}</CardTitle>
      </CardHeader>
      <ul className="divide-y">
        {invoices.map((inv) => (
          <li key={inv.id}>
            <Link href={`/invoices/${inv.id}`} className="grid grid-cols-2 gap-2 px-5 py-4 text-sm hover:bg-secondary/60 md:grid-cols-5 md:items-center">
              <span className="num font-medium">{inv.number}</span>
              <span className="text-muted-foreground max-md:text-right">{inv.billTo.company || inv.billTo.name}</span>
              <span className="text-muted-foreground">Due {formatDate(inv.dueDate)}</span>
              <span className="max-md:text-right">
                <InvoiceStatusBadge status={inv.status} />
              </span>
              <span className="num max-md:col-span-2 md:text-right">
                <span className="font-semibold">{formatMoney(inv.totals.total, inv.currency)}</span>
                {inv.totals.paid > 0 && inv.totals.balance > 0 && (
                  <span className="block text-xs text-muted-foreground">{formatMoney(inv.totals.balance, inv.currency)} left</span>
                )}
              </span>
            </Link>
          </li>
        ))}
        {invoices.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted-foreground">No invoices yet.</li>}
      </ul>
    </Card>
  );
}
