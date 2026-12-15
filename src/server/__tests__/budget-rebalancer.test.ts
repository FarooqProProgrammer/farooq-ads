import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { getDb } from '@/server/db';
import {
  budgetAdjustments,
  budgetRecommendations,
  campaigns,
} from '@/server/db/schema';
import {
  approveRecommendation,
  generateBudgetRecommendations,
  listAdjustments,
  listPendingRecommendations,
  rejectRecommendation,
} from '@/server/services/budget-rebalancer';
import { HttpError } from '@/server/http';
import { resetDb, signUp } from '@/test/api-helpers';

beforeEach(async () => {
  await resetDb();
});

async function seedCampaigns() {
  const db = await getDb();
  const now = new Date();
  await db.insert(campaigns).values([
    {
      platform: 'meta',
      name: 'Meta High',
      externalId: 'meta-1',
      date: now,
      investment: 1000,
      revenue: 4000,
      roas: 4.0,
      spent: 1000,
      status: 'active',
    },
    {
      platform: 'google',
      name: 'Google Mid',
      externalId: 'google-1',
      date: now,
      investment: 800,
      revenue: 2400,
      roas: 3.0,
      spent: 800,
      status: 'active',
    },
    {
      platform: 'tiktok',
      name: 'TikTok Low',
      externalId: 'tiktok-1',
      date: now,
      investment: 500,
      revenue: 500,
      roas: 1.0,
      spent: 500,
      status: 'active',
    },
  ]);
}

describe('budget rebalancer schema', () => {
  it('persists a budget recommendation row', async () => {
    const db = await getDb();
    const [row] = await db
      .insert(budgetRecommendations)
      .values({
        platform: 'meta',
        status: 'PENDING',
        rationale: 'High ROAS — shift spend in',
        suggestedDelta: 240,
      })
      .returning();

    const [found] = await db
      .select()
      .from(budgetRecommendations)
      .where(eq(budgetRecommendations.id, row.id));

    expect(found.platform).toBe('meta');
    expect(found.status).toBe('PENDING');
    expect(found.suggestedDelta).toBe(240);
  });
});

describe('budget rebalancer service', () => {
  it('generates increase for high-ROAS and decrease for low-ROAS platforms', async () => {
    await seedCampaigns();
    const db = await getDb();
    const { created } = await generateBudgetRecommendations(db);
    expect(created).toBeGreaterThanOrEqual(2);

    const pending = await listPendingRecommendations(db);
    const meta = pending.find((r) => r.platform === 'meta');
    const tiktok = pending.find((r) => r.platform === 'tiktok');
    expect(meta?.suggestedDelta).toBe(200); // 0.2 * 1000
    expect(tiktok?.suggestedDelta).toBe(-100); // -0.2 * 500
    expect(pending.find((r) => r.platform === 'google')).toBeUndefined();
  });

  it('does not duplicate PENDING for the same platform', async () => {
    await seedCampaigns();
    const db = await getDb();
    await generateBudgetRecommendations(db);
    const again = await generateBudgetRecommendations(db);
    expect(again.created).toBe(0);
    expect(await listPendingRecommendations(db)).toHaveLength(2);
  });

  it('ignores non-active campaigns when generating recommendations', async () => {
    const db = await getDb();
    const now = new Date();
    await db.insert(campaigns).values([
      {
        platform: 'meta',
        name: 'Paused Low',
        externalId: 'meta-paused',
        date: now,
        investment: 2000,
        revenue: 2000,
        roas: 1.0,
        spent: 2000,
        status: 'paused',
      },
      {
        platform: 'meta',
        name: 'Active High',
        externalId: 'meta-active',
        date: now,
        investment: 1000,
        revenue: 4000,
        roas: 4.0,
        spent: 1000,
        status: 'active',
      },
    ]);
    const { created } = await generateBudgetRecommendations(db);
    expect(created).toBe(1);
    const pending = await listPendingRecommendations(db);
    expect(pending).toHaveLength(1);
    expect(pending[0].platform).toBe('meta');
    expect(pending[0].suggestedDelta).toBe(200);
  });

  it('expires stale pending recommendations and blocks approval', async () => {
    const db = await getDb();
    const past = new Date(Date.now() - 86_400_000);
    const [rec] = await db
      .insert(budgetRecommendations)
      .values({
        platform: 'meta',
        status: 'PENDING',
        rationale: 'Expired',
        suggestedDelta: 50,
        expiresAt: past,
      })
      .returning();

    expect(await listPendingRecommendations(db)).toHaveLength(0);
    const [row] = await db
      .select()
      .from(budgetRecommendations)
      .where(eq(budgetRecommendations.id, rec.id));
    expect(row.status).toBe('EXPIRED');
    await expect(approveRecommendation(db, rec.id, 'user-1')).rejects.toBeInstanceOf(HttpError);
  });

  it('does not recreate a platform the same UTC day after reject', async () => {
    await seedCampaigns();
    const db = await getDb();
    await generateBudgetRecommendations(db);
    const [tiktok] = (await listPendingRecommendations(db)).filter((r) => r.platform === 'tiktok');
    await rejectRecommendation(db, tiktok.id);
    const again = await generateBudgetRecommendations(db);
    expect(again.created).toBe(0);
    expect(await listPendingRecommendations(db)).toHaveLength(1);
  });

  it('approves into a DISPATCHED adjustment with session approvedBy', async () => {
    await seedCampaigns();
    const user = await signUp('approver@omniads.io');
    const db = await getDb();
    await generateBudgetRecommendations(db);
    const [meta] = (await listPendingRecommendations(db)).filter((r) => r.platform === 'meta');
    const result = await approveRecommendation(db, meta.id, user.id);
    expect(result.recommendation.status).toBe('APPROVED');
    expect(result.adjustment.status).toBe('DISPATCHED');
    expect(result.adjustment.actualDelta).toBe(200);
    expect(result.adjustment.autoApproved).toBe(false);
    expect(result.adjustment.approvedBy).toBe(user.id);

    const adjs = await listAdjustments(db);
    expect(adjs[0]).toMatchObject({
      status: 'DISPATCHED',
      autoApproved: false,
      actualDelta: 200,
    });
    expect(adjs[0].createdAt).toMatch(/T/);
    expect(await listPendingRecommendations(db).then((r) => r.find((x) => x.id === meta.id))).toBeUndefined();
  });

  it('rejects without creating an adjustment', async () => {
    await seedCampaigns();
    const db = await getDb();
    await generateBudgetRecommendations(db);
    const [tiktok] = (await listPendingRecommendations(db)).filter((r) => r.platform === 'tiktok');
    await rejectRecommendation(db, tiktok.id);
    expect(await listAdjustments(db)).toHaveLength(0);
    const [row] = await db
      .select()
      .from(budgetRecommendations)
      .where(eq(budgetRecommendations.id, tiktok.id));
    expect(row.status).toBe('REJECTED');
  });

  it('throws not-found style errors for missing approve/reject ids', async () => {
    const db = await getDb();
    await expect(approveRecommendation(db, 'missing', 'u1')).rejects.toBeInstanceOf(HttpError);
    await expect(rejectRecommendation(db, 'missing')).rejects.toBeInstanceOf(HttpError);
    try {
      await approveRecommendation(db, 'missing', 'u1');
    } catch (e) {
      expect((e as HttpError).status).toBe(404);
    }
  });
});

describe('budget rebalancer API', () => {
  it('requires auth for GET recommendations', async () => {
    const { GET } = await import('@/app/api/v1/budget-rebalancer/recommendations/route');
    const { call } = await import('@/test/api-helpers');
    expect((await call(GET)).status).toBe(401);
  });

  it('lists generated recommendations and supports approve/reject', async () => {
    const { GET: listRecs } = await import('@/app/api/v1/budget-rebalancer/recommendations/route');
    const { GET: listAdjs } = await import('@/app/api/v1/budget-rebalancer/adjustments/route');
    const { POST: approve } = await import('@/app/api/v1/budget-rebalancer/recommendations/[id]/approve/route');
    const { POST: reject } = await import('@/app/api/v1/budget-rebalancer/recommendations/[id]/reject/route');
    const { call, signUp } = await import('@/test/api-helpers');
    const { generateBudgetRecommendations } = await import('@/server/services/budget-rebalancer');
    const { getDb } = await import('@/server/db');
    const { campaigns } = await import('@/server/db/schema');

    const user = await signUp('api-br@omniads.io');
    const db = await getDb();
    const now = new Date();
    await db.insert(campaigns).values([
      { platform: 'meta', name: 'M', externalId: 'm-api', date: now, investment: 1000, revenue: 4000, roas: 4, spent: 1000, status: 'active' },
      { platform: 'tiktok', name: 'T', externalId: 't-api', date: now, investment: 500, revenue: 400, roas: 0.8, spent: 500, status: 'active' },
    ]);
    await generateBudgetRecommendations(db);

    const listed = await call(listRecs, { token: user.token });
    expect(listed.status).toBe(200);
    expect(listed.body.length).toBeGreaterThanOrEqual(2);
    expect(listed.body[0]).toHaveProperty('suggestedDelta');

    const meta = listed.body.find((r: { platform: string }) => r.platform === 'meta');
    const tiktok = listed.body.find((r: { platform: string }) => r.platform === 'tiktok');

    const approved = await call(approve, { method: 'POST', token: user.token, params: { id: meta.id }, body: { userId: 'spoof' } });
    expect(approved.status).toBe(200);
    expect(approved.body.adjustment.status).toBe('DISPATCHED');

    const [adjRow] = await db.select().from(budgetAdjustments);
    expect(adjRow.approvedBy).toBe(user.id);
    expect(adjRow.approvedBy).not.toBe('spoof');

    const adjs = await call(listAdjs, { token: user.token });
    expect(adjs.status).toBe(200);
    expect(adjs.body.some((a: { actualDelta: number }) => a.actualDelta === 200)).toBe(true);

    const rejected = await call(reject, { method: 'POST', token: user.token, params: { id: tiktok.id } });
    expect(rejected.status).toBe(200);
    expect(rejected.body.status).toBe('REJECTED');

    const pending = await call(listRecs, { token: user.token });
    expect(pending.body.find((r: { id: string }) => r.id === meta.id)).toBeUndefined();
    expect(pending.body.find((r: { id: string }) => r.id === tiktok.id)).toBeUndefined();
  });
});
