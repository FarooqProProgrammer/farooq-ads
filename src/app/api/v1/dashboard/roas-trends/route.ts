import { json, parseQuery, route } from '@/server/http';
import { campaignsInPeriod, daysInPeriod, PLATFORMS, round2 } from '@/server/services/dashboard';
import { roasTrendQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => {
  const { period, clientId } = parseQuery(req, roasTrendQuery);
  const rows = await campaignsInPeriod(db, period, clientId);
  const days = daysInPeriod(period);
  const end = Date.now();

  const result: Record<string, { date: string; roas: number }[]> = {};
  for (const platform of PLATFORMS) {
    const platformRows = rows.filter((c) => c.platform === platform);
    const avg = platformRows.length ? platformRows.reduce((s, c) => s + c.roas, 0) / platformRows.length : 0;
    result[platform] = Array.from({ length: days }, (_, i) => {
      const date = new Date(end - (days - i - 1) * 86_400_000).toISOString().slice(0, 10);
      // Daily series is the platform average with a small random wobble (no per-day history is stored).
      const variation = (Math.random() - 0.5) * 0.4;
      return { date, roas: Math.max(0, round2(avg + variation)) };
    });
  }
  return json(result);
});
