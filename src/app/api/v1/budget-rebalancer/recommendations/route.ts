import { json, route } from '@/server/http';
import { listPendingRecommendations } from '@/server/services/budget-rebalancer';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => json(await listPendingRecommendations(db)));
