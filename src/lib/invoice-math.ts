/** Invoice money maths, shared by the API and the screens. Calculated in integer cents. */
export type InvoiceStoredStatus = 'DRAFT' | 'SENT' | 'VOID';
export type InvoiceDisplayStatus = InvoiceStoredStatus | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';

export interface InvoiceTotals {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  balance: number;
}

const cents = (n: number) => Math.round(n * 100);

export const lineAmount = (quantity: number, unitAmount: number) => cents(quantity * unitAmount) / 100;

export function computeTotals(input: {
  items: { quantity: number; unitAmount: number; billable: boolean }[];
  discount: number;
  taxPercent: number;
  payments: number[];
}): InvoiceTotals {
  const subtotal = input.items
    .filter((i) => i.billable)
    .reduce((sum, i) => sum + cents(lineAmount(i.quantity, i.unitAmount)), 0);
  const discount = Math.min(cents(input.discount), subtotal);
  const tax = Math.round(((subtotal - discount) * input.taxPercent) / 100);
  const total = subtotal - discount + tax;
  const paid = input.payments.reduce((sum, p) => sum + cents(p), 0);
  return {
    subtotal: subtotal / 100,
    discount: discount / 100,
    tax: tax / 100,
    total: total / 100,
    paid: paid / 100,
    balance: (total - paid) / 100,
  };
}

/** Sets every percent-of-spend fee line from the current spend lines. */
export function applyPercentFees<T extends { kind: string; quantity: number; unitAmount: number; percent?: number | null }>(
  items: T[],
): T[] {
  const spend = items.filter((i) => i.kind === 'SPEND').reduce((s, i) => s + cents(lineAmount(i.quantity, i.unitAmount)), 0);
  return items.map((i) => (i.percent != null ? { ...i, quantity: 1, unitAmount: Math.round((spend * i.percent) / 100) / 100 } : i));
}

/** `today` and `dueDate` are YYYY-MM-DD; an invoice is overdue only after its due date. */
export function deriveStatus(
  stored: InvoiceStoredStatus,
  totals: InvoiceTotals,
  dueDate: string,
  today: string,
): InvoiceDisplayStatus {
  if (stored !== 'SENT') return stored;
  if (totals.balance <= 0) return 'PAID';
  if (dueDate < today) return 'OVERDUE';
  return totals.paid > 0 ? 'PARTIALLY_PAID' : 'SENT';
}
