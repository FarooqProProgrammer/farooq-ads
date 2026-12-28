import { beforeEach, describe, expect, it } from 'vitest';
import { call, resetDb, signUp } from '@/test/api-helpers';
import { getDb } from '@/server/db';
import { campaigns } from '@/server/db/schema';
import { GET as list, POST as create } from '@/app/api/v1/clients/route';
import { GET as detail, PUT as update } from '@/app/api/v1/clients/[id]/route';
import { GET as picker, PUT as assign } from '@/app/api/v1/clients/[id]/campaigns/route';
import { GET as kpis } from '@/app/api/v1/dashboard/kpis/route';
import { GET as allCampaigns } from '@/app/api/v1/dashboard/campaigns/route';
import { GET as top } from '@/app/api/v1/dashboard/campaigns/top/route';
import { GET as platforms } from '@/app/api/v1/dashboard/platform-summary/route';
import { GET as trends } from '@/app/api/v1/dashboard/roas-trends/route';

let token: string;
beforeEach(async () => {
  await resetDb();
  token = (await signUp('team@agency.io')).token;
});

const acme = { name: 'Ali Khan', company: 'Acme Foods', currency: 'PKR', monthlyBudget: 50000, billingMode: 'AGENCY_PAYS', feeFixed: 10000, feePercent: 10 };
const add = async (body: object = acme) => (await call(create, { method: 'POST', token, body })).body;

async function seedCampaigns() {
  const db = await getDb();
  const base = { date: new Date(), investment: 100, revenue: 300, roas: 3, spent: 100 };
  return db
    .insert(campaigns)
    .values([
      { ...base, platform: 'meta', name: 'A', externalId: 'a' },
      { ...base, platform: 'google', name: 'B', externalId: 'b', spent: 40, investment: 40 },
    ])
    .returning();
}

describe('clients', () => {
  it('requires a session', async () => {
    expect((await call(list)).status).toBe(401);
  });

  it('creates, lists and updates a client', async () => {
    const made = await call(create, { method: 'POST', token, body: acme });
    expect(made.status).toBe(201);
    expect(made.body).toMatchObject({ ...acme, status: 'ACTIVE' });

    const updated = await call(update, { method: 'PUT', token, params: { id: made.body.id }, body: { ...acme, status: 'PAUSED' } });
    expect(updated.body.status).toBe('PAUSED');
    expect((await call(list, { token })).body).toHaveLength(1);
  });

  it('rejects a missing name, a bad currency, negative money and a fee over 100%', async () => {
    for (const bad of [{ name: ' ' }, { currency: 'ZZZ' }, { feeFixed: -1 }, { feePercent: 101 }, { monthlyBudget: -5 }]) {
      expect((await call(create, { method: 'POST', token, body: { ...acme, ...bad } })).status, JSON.stringify(bad)).toBe(422);
    }
    expect((await call(detail, { token, params: { id: 'nope' } })).status).toBe(404);
  });

  it('assigns campaigns to one client and filters the dashboard by client', async () => {
    const [a, b] = await seedCampaigns();
    const first = await add();
    const second = await add({ ...acme, company: 'Beta' });

    await call(assign, { method: 'PUT', token, params: { id: first.id }, body: { campaignIds: [a.id, b.id] } });
    // Moving one campaign to another client takes it away from the first.
    await call(assign, { method: 'PUT', token, params: { id: second.id }, body: { campaignIds: [b.id] } });

    const all = await call(picker, { token, params: { id: first.id } });
    expect(all.body.map((c: { clientId: string }) => c.clientId)).toEqual([first.id, second.id]);

    const view = await call(detail, { token, params: { id: first.id } });
    expect(view.body.spent).toBe(100);
    expect(view.body.campaigns.map((c: { id: string }) => c.id)).toEqual([a.id]);

    const q = { token, query: `period=7d&clientId=${second.id}` };
    expect((await call(kpis, q)).body).toMatchObject({ totalCampaigns: 1, totalInvestment: 40 });
    expect((await call(allCampaigns, q)).body).toHaveLength(1);
    expect((await call(top, q)).body).toHaveLength(1);
    expect((await call(platforms, q)).body.filter((p: { campaignCount: number }) => p.campaignCount > 0).map((p: { platform: string }) => p.platform)).toEqual(['google']);
    expect(Object.keys((await call(trends, q)).body)).toContain('google');

    const none = await call(assign, { method: 'PUT', token, params: { id: first.id }, body: { campaignIds: [] } });
    expect(none.body.campaigns).toEqual([]);
    const unknown = await call(assign, { method: 'PUT', token, params: { id: first.id }, body: { campaignIds: ['nope'] } });
    expect(unknown.status).toBe(404);
  });
});
