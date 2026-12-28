import { json, parseQuery, route } from '@/server/http';
import { listAllCampaigns } from '@/server/services/dashboard';
import { periodQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => {
  const { period, clientId } = parseQuery(req, periodQuery);
  return json(await listAllCampaigns(db, period, clientId));
});
