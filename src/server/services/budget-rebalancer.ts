import { and, desc, eq, gt, inArray, lt, or, sql } from 'drizzle-orm';
import type { Db } from '@/server/db';
import {
  budgetAdjustments,
  budgetRecommendations,
  campaigns,
} from '@/server/db/schema';
import { iso, notFound } from '@/server/http';

const LOW_ROAS = 2;
const HIGH_ROAS = 3.5;
const DELTA_FRACTION = 0.2;

export function endOfUtcDay(d: Date = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
}

function startOfUtcDay(d: Date = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
}

export async function expireStaleRecommendations(db: Db): Promise<number> {
  const now = new Date();
  const rows = await db
    .update(budgetRecommendations)
    .set({ status: 'EXPIRED' })
    .where(
      and(eq(budgetRecommendations.status, 'PENDING'), lt(budgetRecommendations.expiresAt, now)),
    )
    .returning({ id: budgetRecommendations.id });
  return rows.length;
}

function serializeRecommendation(row: typeof budgetRecommendations.$inferSelect) {
  return {
    id: row.id,
    platform: row.platform,
    status: row.status,
    rationale: row.rationale,
    suggestedDelta: row.suggestedDelta,
  };
}

function serializeAdjustment(row: typeof budgetAdjustments.$inferSelect) {
  return {
    id: row.id,
    status: row.status,
    autoApproved: row.autoApproved,
    actualDelta: row.actualDelta,
    createdAt: iso(row.createdAt) ?? new Date().toISOString(),
  };
}

export async function listPendingRecommendations(db: Db) {
  await expireStaleRecommendations(db);
  const now = new Date();
  const rows = await db
    .select()
    .from(budgetRecommendations)
    .where(
      and(
        eq(budgetRecommendations.status, 'PENDING'),
        or(sql`${budgetRecommendations.expiresAt} IS NULL`, gt(budgetRecommendations.expiresAt, now)),
      ),
    )
    .orderBy(desc(budgetRecommendations.createdAt));
  return rows.map(serializeRecommendation);
}

export async function listAdjustments(db: Db, limit = 50) {
  const rows = await db
    .select()
    .from(budgetAdjustments)
    .orderBy(desc(budgetAdjustments.createdAt))
    .limit(limit);
  return rows.map(serializeAdjustment);
}

export async function generateBudgetRecommendations(db: Db): Promise<{ created: number }> {
  await expireStaleRecommendations(db);

  const campaignRows = await db.select().from(campaigns).where(eq(campaigns.status, 'active'));
  if (campaignRows.length === 0) return { created: 0 };

  type Agg = { spent: number; roasSum: number; roasWeight: number };
  const byPlatform = new Map<string, Agg>();
  for (const c of campaignRows) {
    const cur = byPlatform.get(c.platform) ?? { spent: 0, roasSum: 0, roasWeight: 0 };
    cur.spent += c.spent;
    if (c.spent > 0) {
      cur.roasSum += c.roas * c.spent;
      cur.roasWeight += c.spent;
    }
    byPlatform.set(c.platform, cur);
  }

  const dayStart = startOfUtcDay();
  const existing = await db
    .select()
    .from(budgetRecommendations)
    .where(
      or(
        eq(budgetRecommendations.status, 'PENDING'),
        and(
          inArray(budgetRecommendations.status, ['APPROVED', 'REJECTED']),
          gt(budgetRecommendations.createdAt, dayStart),
        ),
      ),
    );
  const blocked = new Set(existing.map((r) => r.platform));

  const expiresAt = endOfUtcDay();
  let created = 0;

  for (const [platform, agg] of byPlatform) {
    if (blocked.has(platform) || agg.spent <= 0 || agg.roasWeight <= 0) continue;
    const avgRoas = agg.roasSum / agg.roasWeight;
    let suggestedDelta = 0;
    let rationale = '';
    if (avgRoas >= HIGH_ROAS) {
      suggestedDelta = Math.round(agg.spent * DELTA_FRACTION * 100) / 100;
      rationale = `Platform ROAS ${avgRoas.toFixed(2)}x is strong; increase spend by ${DELTA_FRACTION * 100}% of current spend.`;
    } else if (avgRoas < LOW_ROAS) {
      suggestedDelta = -Math.round(agg.spent * DELTA_FRACTION * 100) / 100;
      rationale = `Platform ROAS ${avgRoas.toFixed(2)}x is weak; decrease spend by ${DELTA_FRACTION * 100}% of current spend.`;
    } else {
      continue;
    }

    await db.insert(budgetRecommendations).values({
      platform,
      status: 'PENDING',
      rationale,
      suggestedDelta,
      expiresAt,
    });
    created += 1;
  }

  return { created };
}

export async function approveRecommendation(db: Db, id: string, approvedBy: string) {
  await expireStaleRecommendations(db);
  const now = new Date();
  const [rec] = await db
    .select()
    .from(budgetRecommendations)
    .where(eq(budgetRecommendations.id, id));
  if (!rec || rec.status !== 'PENDING') throw notFound('Item');
  if (rec.expiresAt && rec.expiresAt < now) {
    await db
      .update(budgetRecommendations)
      .set({ status: 'EXPIRED' })
      .where(eq(budgetRecommendations.id, id));
    throw notFound('Item');
  }

  const [recommendation] = await db
    .update(budgetRecommendations)
    .set({ status: 'APPROVED' })
    .where(eq(budgetRecommendations.id, id))
    .returning();

  const [adjustment] = await db
    .insert(budgetAdjustments)
    .values({
      recommendationId: id,
      status: 'DISPATCHED',
      autoApproved: false,
      actualDelta: rec.suggestedDelta,
      approvedBy,
      dispatchedAt: now,
    })
    .returning();

  return { recommendation, adjustment };
}

export async function rejectRecommendation(db: Db, id: string) {
  const [rec] = await db
    .select()
    .from(budgetRecommendations)
    .where(eq(budgetRecommendations.id, id));
  if (!rec || rec.status !== 'PENDING') throw notFound('Item');

  const [recommendation] = await db
    .update(budgetRecommendations)
    .set({ status: 'REJECTED' })
    .where(eq(budgetRecommendations.id, id))
    .returning();

  return { recommendation };
}
