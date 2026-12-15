import { json, route } from '@/server/http';
import { rejectRecommendation } from '@/server/services/budget-rebalancer';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ db, params }) => {
  const { recommendation } = await rejectRecommendation(db, params.id);
  return json({
    id: recommendation.id,
    platform: recommendation.platform,
    status: recommendation.status,
    rationale: recommendation.rationale,
    suggestedDelta: recommendation.suggestedDelta,
  });
});
