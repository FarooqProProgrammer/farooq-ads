'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { InvoiceDetail } from '@/lib/types';
import { formatDate, formatLabel, formatMoney } from '@/lib/utils';

const METHODS = ['BANK_TRANSFER', 'CASH', 'CARD', 'CHEQUE', 'OTHER'];
const today = () => new Date().toISOString().slice(0, 10);

export function Payments({
  invoice,
  busy,
  onAdd,
  onRemove,
}: {
  invoice: InvoiceDetail;
  busy: boolean;
  onAdd: (body: Record<string, unknown>) => void;
  onRemove: (paymentId: string) => void;
}) {
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [reference, setReference] = useState('');

  return (
    <Card className="space-y-4 p-5 print:hidden">
      <h2 className="display text-lg font-medium">Payments received</h2>
      <ul className="divide-y text-sm">
        {invoice.payments.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2">
            <span>
              <span className="num font-medium">{formatMoney(p.amount, invoice.currency)}</span> on {formatDate(p.paidOn)} by{' '}
              {formatLabel(p.method).toLowerCase()}
              {p.reference && <span className="text-muted-foreground"> (ref. {p.reference})</span>}
            </span>
            <Button variant="link" size="sm" className="text-destructive" aria-label={`Remove payment of ${formatMoney(p.amount, invoice.currency)}`} onClick={() => onRemove(p.id)}>
              Remove
            </Button>
          </li>
        ))}
        {invoice.payments.length === 0 && <li className="py-2 text-muted-foreground">Nothing received yet.</li>}
      </ul>
      {invoice.totals.balance > 0 && (
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            onAdd({ amount: Number(amount), paidOn, method, reference });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="amount">Payment amount</Label>
            <Input id="amount" type="number" min={0.01} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="paidOn">Received on</Label>
            <Input id="paidOn" type="date" required value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="method">Method</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger id="method" aria-label="Method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METHODS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {formatLabel(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reference">Reference</Label>
            <Input id="reference" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy} className="justify-self-start">
            Record payment
          </Button>
        </form>
      )}
    </Card>
  );
}
