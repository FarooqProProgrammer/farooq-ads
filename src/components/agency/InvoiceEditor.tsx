'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ConfirmButton } from '@/components/agency/ConfirmButton';
import { InvoiceTotals } from '@/components/agency/InvoiceTotals';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { applyPercentFees, computeTotals } from '@/lib/invoice-math';
import type { InvoiceDetail, InvoiceItem } from '@/lib/types';

interface Line {
  key: number;
  kind: InvoiceItem['kind'];
  description: string;
  quantity: string;
  unitAmount: string;
  billable: boolean;
  percent: number | null;
}

export interface DraftBody {
  issueDate: string;
  dueDate: string;
  discount: number;
  taxPercent: number;
  notes: string;
  items: Omit<InvoiceItem, 'id'>[];
}

export function InvoiceEditor({
  invoice,
  busy,
  onSave,
  onSend,
  onVoid,
}: {
  invoice: InvoiceDetail;
  busy: boolean;
  onSave: (body: DraftBody) => void;
  onSend: (body: DraftBody) => void;
  onVoid: () => void;
}) {
  const [lines, setLines] = useState<Line[]>(() =>
    invoice.items.map((i, key) => ({ ...i, key, quantity: String(i.quantity), unitAmount: String(i.unitAmount) })),
  );
  const [fields, setFields] = useState({
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    discount: String(invoice.discount),
    taxPercent: String(invoice.taxPercent),
    notes: invoice.notes ?? '',
  });

  const items = applyPercentFees(
    lines.map(({ kind, description, billable, percent, quantity, unitAmount }) => ({
      kind,
      description,
      billable,
      percent,
      quantity: Number(quantity),
      unitAmount: Number(unitAmount),
    })),
  );
  const body: DraftBody = { ...fields, discount: Number(fields.discount), taxPercent: Number(fields.taxPercent), items };
  const totals = computeTotals({ items, discount: body.discount, taxPercent: body.taxPercent, payments: [] });
  const edit = (key: number, change: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...change } : l)));
  const addLine = () =>
    setLines((ls) => [
      ...ls,
      { key: Math.max(-1, ...ls.map((l) => l.key)) + 1, kind: 'OTHER', description: '', quantity: '1', unitAmount: '0', billable: true, percent: null },
    ]);

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(body);
      }}
    >
      <Card className="rise space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {(['issueDate', 'dueDate'] as const).map((key) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{key === 'issueDate' ? 'Issue date' : 'Due date'}</Label>
              <Input id={key} type="date" required value={fields[key]} onChange={(e) => setFields({ ...fields, [key]: e.target.value })} />
            </div>
          ))}
        </div>

        <ul className="divide-y border-y">
          {lines.map((line, index) => {
            const n = index + 1;
            const derived = line.percent !== null;
            return (
              <li key={line.key} className="grid grid-cols-2 items-end gap-3 py-3 md:grid-cols-[1fr_6rem_9rem_5rem_2.5rem]">
                <div className="space-y-1.5 max-md:col-span-2">
                  <Label htmlFor={`d${line.key}`}>Description, line {n}</Label>
                  <Input id={`d${line.key}`} required value={line.description} onChange={(e) => edit(line.key, { description: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`q${line.key}`}>Quantity</Label>
                  <Input id={`q${line.key}`} type="number" min={0.01} step="0.01" disabled={derived} value={derived ? 1 : line.quantity} onChange={(e) => edit(line.key, { quantity: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`a${line.key}`}>Amount, line {n}</Label>
                  <Input id={`a${line.key}`} type="number" min={0} step="0.01" disabled={derived} value={derived ? items[index].unitAmount : line.unitAmount} onChange={(e) => edit(line.key, { unitAmount: e.target.value })} />
                </div>
                <div className="flex h-10 items-center gap-2">
                  <Checkbox id={`b${line.key}`} checked={line.billable} onCheckedChange={(on) => edit(line.key, { billable: on === true })} />
                  <Label htmlFor={`b${line.key}`}>Charge</Label>
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove line ${n}`} onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
        <Button type="button" variant="outline" size="sm" onClick={addLine}>
          Add line
        </Button>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="discount">Discount</Label>
            <Input id="discount" type="number" min={0} step="0.01" value={fields.discount} onChange={(e) => setFields({ ...fields, discount: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tax">Tax percent</Label>
            <Input id="tax" type="number" min={0} max={100} step="0.01" value={fields.taxPercent} onChange={(e) => setFields({ ...fields, taxPercent: e.target.value })} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="notes">Notes on the invoice</Label>
            <Textarea id="notes" value={fields.notes} onChange={(e) => setFields({ ...fields, notes: e.target.value })} />
          </div>
        </div>
        <InvoiceTotals totals={totals} currency={invoice.currency} taxPercent={body.taxPercent} />
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="outline" disabled={busy}>
          Save draft
        </Button>
        <ConfirmButton label="Mark as sent" question="A sent invoice cannot be edited. This does not email it: save the PDF and send it yourself." onConfirm={() => onSend(body)} />
        <ConfirmButton label="Void" variant="outline" question="The number stays used and the invoice can no longer be changed." onConfirm={onVoid} />
      </div>
    </form>
  );
}
