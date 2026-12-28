import { beforeEach, describe, expect, it } from 'vitest';
import { call, resetDb, signUp } from '@/test/api-helpers';
import { getDb } from '@/server/db';
import { campaigns } from '@/server/db/schema';
import { POST as createClient } from '@/app/api/v1/clients/route';
import { PUT as updateClient } from '@/app/api/v1/clients/[id]/route';
import { PUT as assign } from '@/app/api/v1/clients/[id]/campaigns/route';
import { GET as list, POST as create } from '@/app/api/v1/invoices/route';
import { GET as detail, PUT as update } from '@/app/api/v1/invoices/[id]/route';
import { POST as send } from '@/app/api/v1/invoices/[id]/send/route';
import { POST as voidIt } from '@/app/api/v1/invoices/[id]/void/route';
import { POST as pay } from '@/app/api/v1/invoices/[id]/payments/route';
import { DELETE as unpay } from '@/app/api/v1/invoices/[id]/payments/[paymentId]/route';
import { PUT as saveSettings } from '@/app/api/v1/settings/route';

let token: string;
beforeEach(async () => {
  await resetDb();
  token = (await signUp('boss@agency.io', 'ADMIN')).token;
});

const base = { name: 'Ali Khan', company: 'Acme', currency: 'PKR', billingMode: 'AGENCY_PAYS', feeFixed: 1000, feePercent: 10 };

async function client(extra: object = {}) {
  const body = (await call(createClient, { method: 'POST', token, body: { ...base, ...extra } })).body;
  const db = await getDb();
  const [c] = await db
    .insert(campaigns)
    .values({ platform: 'meta', name: 'A', externalId: body.id, date: new Date(), spent: 5000 })
    .returning();
  await call(assign, { method: 'PUT', token, params: { id: body.id }, body: { campaignIds: [c.id] } });
  return body;
}

const draft = async (clientId: string) => (await call(create, { method: 'POST', token, body: { clientId } })).body;
const on = (id: string, extra: object = {}) => ({ method: 'POST', token, params: { id }, ...extra });
const payment = (id: string, amount: number) => call(pay, on(id, { body: { amount, paidOn: '2030-01-01' } }));
const edit = (inv: { id: string; issueDate: string; dueDate: string }, body: object) =>
  call(update, { method: 'PUT', token, params: { id: inv.id }, body: { issueDate: inv.issueDate, dueDate: inv.dueDate, items: [], ...body } });

describe('invoices', () => {
  it('pre-fills spend and fees, numbers in order, and recalculates the percent fee', async () => {
    const c = await client();
    const inv = await draft(c.id);
    expect(inv.number).toMatch(/^INV-\d{4}-0001$/);
    expect(inv.status).toBe('DRAFT');
    expect(inv.items.map((i: { unitAmount: number }) => i.unitAmount)).toEqual([5000, 1000, 500]);
    expect(inv.totals.total).toBe(6500);

    const items = inv.items.map((i: { kind: string }) => (i.kind === 'SPEND' ? { ...i, unitAmount: 8000 } : i));
    const saved = await edit(inv, { items, discount: 800, taxPercent: 10 });
    expect(saved.body.totals).toMatchObject({ subtotal: 9800, discount: 800, tax: 900, total: 9900 });

    const [two, three] = await Promise.all([draft(c.id), draft(c.id)]);
    expect(new Set([two.number.slice(-4), three.number.slice(-4)])).toEqual(new Set(['0002', '0003']));
    expect((await call(list, { token, query: `clientId=${c.id}` })).body).toHaveLength(3);
  });

  it('shows spend but does not bill it when the client pays the platforms', async () => {
    const inv = await draft((await client({ billingMode: 'CLIENT_PAYS' })).id);
    expect(inv.items[0]).toMatchObject({ kind: 'SPEND', billable: false, unitAmount: 5000 });
    expect(inv.totals.total).toBe(1500);
  });

  it('freezes a sent invoice, including client and agency details', async () => {
    await call(saveSettings, { method: 'PUT', token, body: { values: { AGENCY_NAME: 'Farooq Ads', AGENCY_LOGO_URL: 'javascript:alert(1)' } } });
    const c = await client();
    const inv = await draft(c.id);
    const sent = await call(send, on(inv.id));
    expect(sent.body).toMatchObject({ status: 'SENT', billTo: { company: 'Acme' }, agency: { name: 'Farooq Ads', logoUrl: null } });

    await call(updateClient, { method: 'PUT', token, params: { id: c.id }, body: { ...base, company: 'Renamed' } });
    await call(saveSettings, { method: 'PUT', token, body: { values: { AGENCY_NAME: 'Other' } } });
    const after = await call(detail, { token, params: { id: inv.id } });
    expect(after.body.billTo.company).toBe('Acme');
    expect(after.body.agency.name).toBe('Farooq Ads');
    expect((await edit(inv, {})).status).toBe(409);
    expect((await call(send, on(inv.id))).status).toBe(409);
  });

  it('records payments up to the balance only, and refuses to void a paid invoice', async () => {
    const inv = await draft((await client()).id);
    expect((await payment(inv.id, 100)).status).toBe(409);
    await call(send, on(inv.id));

    expect((await payment(inv.id, 0)).status).toBe(422);
    expect((await payment(inv.id, 6500.01)).status).toBe(422);
    const part = await payment(inv.id, 500);
    expect(part.body).toMatchObject({ status: 'PARTIALLY_PAID', totals: { paid: 500, balance: 6000 } });
    expect((await call(voidIt, on(inv.id))).status).toBe(409);

    const both = await Promise.all([payment(inv.id, 6000), payment(inv.id, 6000)]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 422]);
    const paid = (await call(detail, { token, params: { id: inv.id } })).body;
    expect(paid.status).toBe('PAID');

    for (const p of paid.payments) {
      await call(unpay, { method: 'DELETE', token, params: { id: inv.id, paymentId: p.id } });
    }
    expect((await call(unpay, { method: 'DELETE', token, params: { id: inv.id, paymentId: 'nope' } })).status).toBe(404);
    expect((await call(voidIt, on(inv.id))).body.status).toBe('VOID');
    expect((await call(voidIt, on(inv.id))).status).toBe(409);
  });

  it('validates edits and will not send an invoice with nothing to bill', async () => {
    const inv = await draft((await client({ feeFixed: 0, feePercent: 0, billingMode: 'CLIENT_PAYS' })).id);
    expect((await call(send, on(inv.id))).status).toBe(422);
    expect((await edit(inv, { discount: -1 })).status).toBe(422);
    expect((await edit(inv, { dueDate: '2000-01-01' })).status).toBe(422);
    expect((await edit(inv, { issueDate: '2030-02-31', dueDate: '2030-03-10' })).status).toBe(422);
    expect((await edit(inv, { items: [{ description: ' ', quantity: 1, unitAmount: 1 }] })).status).toBe(422);
    expect((await call(create, { method: 'POST', token, body: { clientId: 'nope' } })).status).toBe(404);
    expect((await call(detail, { token, params: { id: 'nope' } })).status).toBe(404);
    expect((await call(send, on('nope'))).status).toBe(404);
  });
});
