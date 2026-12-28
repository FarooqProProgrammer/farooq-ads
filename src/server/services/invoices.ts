import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { z } from 'zod';
import type { Db } from '@/server/db';
import { campaigns, clients, invoiceCounters, invoiceItems, invoices, payments, type Party } from '@/server/db/schema';
import { HttpError, notFound } from '@/server/http';
import { applyPercentFees, computeTotals, deriveStatus } from '@/lib/invoice-math';
import { platformName } from '@/lib/utils';
import type { paymentSchema, updateInvoiceSchema } from '@/server/validation';
import { findClient } from './clients';
import { getSettingReader } from './app-settings';

type InvoiceRow = typeof invoices.$inferSelect;
type ItemRow = typeof invoiceItems.$inferSelect;
type PaymentRow = typeof payments.$inferSelect;
type NewItem = Omit<typeof invoiceItems.$inferInsert, 'invoiceId' | 'id' | 'position'>;

const DUE_IN_DAYS = 7;
const dateAfter = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const party = (c: typeof clients.$inferSelect): Party => ({
  name: c.name,
  company: c.company,
  address: c.address,
  email: c.email,
  phone: c.phone,
});

async function agencyParty(db: Db): Promise<Party> {
  const value = await getSettingReader(db);
  const logo = value('AGENCY_LOGO_URL');
  return {
    name: value('AGENCY_NAME') ?? 'Your agency',
    address: value('AGENCY_ADDRESS'),
    email: value('AGENCY_EMAIL'),
    phone: value('AGENCY_PHONE'),
    logoUrl: logo && /^https?:\/\//i.test(logo) ? logo : null,
    paymentInstructions: value('AGENCY_PAYMENT_INSTRUCTIONS'),
  };
}

function view(inv: InvoiceRow, items: ItemRow[], paid: PaymentRow[]) {
  const totals = computeTotals({
    items,
    discount: inv.discount,
    taxPercent: inv.taxPercent,
    payments: paid.map((p) => p.amount),
  });
  return { ...inv, status: deriveStatus(inv.status, totals, inv.dueDate, dateAfter(0)), totals };
}

async function rowsFor(db: Db, ids: string[]) {
  if (!ids.length) return { items: [] as ItemRow[], paid: [] as PaymentRow[] };
  const items = await db.select().from(invoiceItems).where(inArray(invoiceItems.invoiceId, ids)).orderBy(asc(invoiceItems.position));
  const paid = await db
    .select()
    .from(payments)
    .where(inArray(payments.invoiceId, ids))
    .orderBy(asc(payments.paidOn), asc(payments.createdAt));
  return { items, paid };
}

export async function listInvoices(db: Db, clientId?: string) {
  const rows = await db
    .select()
    .from(invoices)
    .where(clientId ? eq(invoices.clientId, clientId) : undefined)
    .orderBy(desc(invoices.number));
  const { items, paid } = await rowsFor(db, rows.map((r) => r.id));
  return rows.map((r) =>
    view(r, items.filter((i) => i.invoiceId === r.id), paid.filter((p) => p.invoiceId === r.id)),
  );
}

export async function invoiceDetail(db: Db, id: string) {
  const [row] = await db.select().from(invoices).where(eq(invoices.id, id));
  if (!row) throw notFound('Invoice');
  const { items, paid } = await rowsFor(db, [id]);
  return { ...view(row, items, paid), agency: row.agency ?? (await agencyParty(db)), items, payments: paid };
}

async function replaceItems(db: Db, invoiceId: string, items: NewItem[]) {
  await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  if (items.length) {
    await db
      .insert(invoiceItems)
      .values(applyPercentFees(items.map((i) => ({ ...i, kind: i.kind ?? 'OTHER', quantity: i.quantity ?? 1 }))).map((i, position) => ({ ...i, invoiceId, position })));
  }
}

/** Draft lines from the client's fee terms and the spend recorded on their campaigns. */
async function suggestedItems(db: Db, client: typeof clients.$inferSelect): Promise<NewItem[]> {
  const rows = await db.select().from(campaigns).where(eq(campaigns.clientId, client.id));
  const spend = new Map<string, number>();
  for (const c of rows) spend.set(c.platform, (spend.get(c.platform) ?? 0) + c.spent);
  const billSpend = client.billingMode === 'AGENCY_PAYS';
  const items: NewItem[] = [...spend]
    .filter(([, amount]) => amount > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([platform, amount]) => ({
      kind: 'SPEND' as const,
      description: `${platformName(platform)} ad spend${billSpend ? '' : ' (paid by you directly)'}`,
      quantity: 1,
      unitAmount: Math.round(amount * 100) / 100,
      billable: billSpend,
    }));
  if (client.feeFixed > 0) {
    items.push({ kind: 'FEE', description: 'Agency management fee', quantity: 1, unitAmount: client.feeFixed, billable: true });
  }
  if (client.feePercent > 0) {
    items.push({ kind: 'FEE', description: `Agency fee (${client.feePercent}% of ad spend)`, quantity: 1, unitAmount: 0, billable: true, percent: client.feePercent });
  }
  return items;
}

export async function createDraft(db: Db, clientId: string) {
  const client = await findClient(db, clientId);
  const items = await suggestedItems(db, client);
  const issueDate = dateAfter(0);
  const year = Number(issueDate.slice(0, 4));
  const id = await db.transaction(async (tx) => {
    const [{ last }] = await tx
      .insert(invoiceCounters)
      .values({ year, last: 1 })
      .onConflictDoUpdate({ target: invoiceCounters.year, set: { last: sql`${invoiceCounters.last} + 1` } })
      .returning();
    const [row] = await tx
      .insert(invoices)
      .values({
        number: `INV-${year}-${String(last).padStart(4, '0')}`,
        clientId,
        currency: client.currency,
        issueDate,
        dueDate: dateAfter(DUE_IN_DAYS),
        billTo: party(client),
      })
      .returning({ id: invoices.id });
    await replaceItems(tx as unknown as Db, row.id, items);
    return row.id;
  });
  return invoiceDetail(db, id);
}

/** Runs `work` in a transaction holding the invoice row, so concurrent changes queue up. */
async function withInvoice(db: Db, id: string, work: (tx: Db, invoice: InvoiceRow) => Promise<void>) {
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(invoices).where(eq(invoices.id, id)).for('update');
    if (!row) throw notFound('Invoice');
    await work(tx as unknown as Db, row);
  });
  return invoiceDetail(db, id);
}

const requireDraft = (inv: InvoiceRow) => {
  if (inv.status !== 'DRAFT') throw new HttpError(409, 'Only a draft can be changed. Void this invoice and make a new one.');
};

export const updateDraft = (db: Db, id: string, body: z.output<typeof updateInvoiceSchema>) =>
  withInvoice(db, id, async (tx, inv) => {
    requireDraft(inv);
    const { items, ...fields } = body;
    await replaceItems(tx, id, items);
    await tx.update(invoices).set(fields).where(eq(invoices.id, id));
  });

export async function sendInvoice(db: Db, id: string) {
  const agency = await agencyParty(db);
  return withInvoice(db, id, async (tx, inv) => {
    requireDraft(inv);
    const { items } = await rowsFor(tx, [id]);
    if (!items.some((i) => i.billable)) throw new HttpError(422, 'Add at least one billable line before sending');
    const client = await findClient(tx, inv.clientId);
    await tx.update(invoices).set({ status: 'SENT', billTo: party(client), agency }).where(eq(invoices.id, id));
  });
}

export const voidInvoice = (db: Db, id: string) =>
  withInvoice(db, id, async (tx, inv) => {
    if (inv.status === 'VOID') throw new HttpError(409, 'Invoice is already void');
    const { paid } = await rowsFor(tx, [id]);
    if (paid.length) throw new HttpError(409, 'Remove the recorded payments before voiding');
    await tx.update(invoices).set({ status: 'VOID' }).where(eq(invoices.id, id));
  });

export const addPayment = (db: Db, id: string, body: z.output<typeof paymentSchema>) =>
  withInvoice(db, id, async (tx, inv) => {
    if (inv.status !== 'SENT') throw new HttpError(409, 'Payments can only be recorded on a sent invoice');
    const { items, paid } = await rowsFor(tx, [id]);
    const { balance } = view(inv, items, paid).totals;
    if (body.amount > balance) throw new HttpError(422, `Amount is more than the balance of ${balance}`);
    await tx.insert(payments).values({ ...body, invoiceId: id });
  });

export const removePayment = (db: Db, id: string, paymentId: string) =>
  withInvoice(db, id, async (tx) => {
    const { paid } = await rowsFor(tx, [id]);
    if (!paid.some((p) => p.id === paymentId)) throw notFound('Payment');
    await tx.delete(payments).where(eq(payments.id, paymentId));
  });
