import { describe, expect, it } from 'vitest';
import { applyPercentFees, computeTotals, deriveStatus } from '@/lib/invoice-math';
import { formatMoney } from '@/lib/utils';

const item = (quantity: number, unitAmount: number, billable = true) => ({ quantity, unitAmount, billable });

describe('computeTotals', () => {
  it('adds billable lines in cents, then discounts, then taxes', () => {
    const t = computeTotals({ items: [item(3, 0.1), item(1, 0.2), item(1, 999, false)], discount: 0.1, taxPercent: 17, payments: [0.2] });
    expect(t).toEqual({ subtotal: 0.5, discount: 0.1, tax: 0.07, total: 0.47, paid: 0.2, balance: 0.27 });
  });

  it('never lets a discount make the total negative', () => {
    const t = computeTotals({ items: [item(1, 100)], discount: 500, taxPercent: 10, payments: [] });
    expect(t).toMatchObject({ discount: 100, tax: 0, total: 0, balance: 0 });
  });
});

describe('deriveStatus', () => {
  const totals = (balance: number, paid = 0) => ({ subtotal: 100, discount: 0, tax: 0, total: 100, paid, balance });
  const today = '2026-05-10';

  it.each([
    ['DRAFT', totals(100), '2026-01-01', 'DRAFT'],
    ['VOID', totals(100), '2026-01-01', 'VOID'],
    ['SENT', totals(100), today, 'SENT'],
    ['SENT', totals(100), '2026-05-09', 'OVERDUE'],
    ['SENT', totals(60, 40), today, 'PARTIALLY_PAID'],
    ['SENT', totals(60, 40), '2026-05-09', 'OVERDUE'],
    ['SENT', totals(0, 100), '2026-05-09', 'PAID'],
  ] as const)('%s with %o due %s is %s', (stored, t, due, expected) => {
    expect(deriveStatus(stored, t, due, today)).toBe(expected);
  });
});

describe('formatMoney', () => {
  it('shows the currency and two decimals', () => {
    expect(formatMoney(1234.5, 'PKR')).toMatch(/PKR\s1,234\.50/);
    expect(formatMoney(5, 'USD')).toBe('$5.00');
  });
});

describe('applyPercentFees', () => {
  it('derives a percent fee from all spend lines, billed or not', () => {
    const lines = [
      { kind: 'SPEND', quantity: 1, unitAmount: 1000, billable: false, percent: null },
      { kind: 'SPEND', quantity: 2, unitAmount: 250, billable: true, percent: null },
      { kind: 'FEE', quantity: 9, unitAmount: 1, billable: true, percent: 12.5 },
      { kind: 'OTHER', quantity: 1, unitAmount: 7, billable: true, percent: null },
    ];
    const out = applyPercentFees(lines);
    expect(out[2]).toMatchObject({ quantity: 1, unitAmount: 187.5 });
    expect(out[3]).toEqual(lines[3]);
  });
});
