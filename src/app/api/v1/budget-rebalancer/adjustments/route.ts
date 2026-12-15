import { json, route } from '@/server/http';
import { listAdjustments } from '@/server/services/budget-rebalancer';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => json(await listAdjustments(db, 50)));
