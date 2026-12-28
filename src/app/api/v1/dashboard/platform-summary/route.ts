import { json, parseQuery, route } from '@/server/http';
import { campaignsInPeriod, PLATFORMS, safeRoas } from '@/server/services/dashboard';
import { periodQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => {
  const { period, clientId } = parseQuery(req, periodQuery);
  const rows = await campaignsInPeriod(db, period, clientId);
  return json(
    PLATFORMS.map((platform) => {
      const p = rows.filter((c) => c.platform === platform);
      const investment = p.reduce((s, c) => s + c.investment, 0);
      const revenue = p.reduce((s, c) => s + c.revenue, 0);
      return { platform, investment, revenue, roas: safeRoas(revenue, investment), campaignCount: p.length };
    }),
  );
});
