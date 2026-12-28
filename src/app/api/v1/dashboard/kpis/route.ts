import { json, parseQuery, route } from '@/server/http';
import { campaignsInPeriod, safeRoas } from '@/server/services/dashboard';
import { periodQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => {
  const { period, clientId } = parseQuery(req, periodQuery);
  const rows = await campaignsInPeriod(db, period, clientId);
  const totalInvestment = rows.reduce((s, c) => s + c.investment, 0);
  const totalRevenue = rows.reduce((s, c) => s + c.revenue, 0);
  return json({
    totalInvestment,
    totalRevenue,
    avgRoas: safeRoas(totalRevenue, totalInvestment),
    totalCampaigns: rows.length,
    period,
  });
});
