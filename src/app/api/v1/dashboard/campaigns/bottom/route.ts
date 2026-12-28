import { json, parseQuery, route } from '@/server/http';
import { rankedCampaigns } from '@/server/services/dashboard';
import { topBottomQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => {
  const { period, limit, clientId } = parseQuery(req, topBottomQuery);
  return json(await rankedCampaigns(db, period, limit, 'bottom', clientId));
});
