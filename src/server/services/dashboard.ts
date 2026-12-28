import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';
import type { Db } from '@/server/db';
import { campaigns } from '@/server/db/schema';

export const PLATFORMS = ['google', 'meta', 'tiktok'] as const;

export function daysInPeriod(period: string): number {
  return ({ today: 1, '7d': 7, '30d': 30, '90d': 90 } as Record<string, number>)[period] ?? 30;
}

export function parsePeriod(period: string): { start: Date; end: Date } {
  const end = new Date();
  const start = new Date(end);
  if (period === 'today') start.setUTCHours(0, 0, 0, 0);
  else start.setTime(end.getTime() - daysInPeriod(period) * 86_400_000);
  return { start, end };
}

const inPeriod = (period: string, clientId?: string) => {
  const { start, end } = parsePeriod(period);
  return and(
    gte(campaigns.date, start),
    lte(campaigns.date, end),
    clientId ? eq(campaigns.clientId, clientId) : undefined,
  );
};

export const campaignsInPeriod = (db: Db, period: string, clientId?: string) =>
  db.select().from(campaigns).where(inPeriod(period, clientId));

export function serializeCampaignRow(c: typeof campaigns.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    platform: c.platform,
    investment: c.investment,
    revenue: c.revenue,
    roas: c.roas,
    status: c.status ?? 'unknown',
  };
}

export async function listAllCampaigns(db: Db, period: string, clientId?: string) {
  const rows = await db
    .select()
    .from(campaigns)
    .where(inPeriod(period, clientId))
    .orderBy(desc(campaigns.roas), asc(campaigns.name));
  return rows.map(serializeCampaignRow);
}

export async function rankedCampaigns(
  db: Db,
  period: string,
  limit: number,
  dir: 'top' | 'bottom',
  clientId?: string,
) {
  const rows = await db
    .select()
    .from(campaigns)
    .where(inPeriod(period, clientId))
    .orderBy(dir === 'top' ? desc(campaigns.roas) : asc(campaigns.roas))
    .limit(limit);
  return rows.map((c) => {
    const { status: _status, ...summary } = serializeCampaignRow(c);
    return summary;
  });
}

const round2 = (n: number) => Math.round(n * 100) / 100;
export const safeRoas = (revenue: number, investment: number) => (investment > 0 ? round2(revenue / investment) : 0);
export { round2 };
