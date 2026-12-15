import { json, route } from '@/server/http';
import { approveRecommendation } from '@/server/services/budget-rebalancer';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ db, params, user }) => {
  const result = await approveRecommendation(db, params.id, user.userId);
  return json({
    recommendation: {
      id: result.recommendation.id,
      platform: result.recommendation.platform,
      status: result.recommendation.status,
      rationale: result.recommendation.rationale,
      suggestedDelta: result.recommendation.suggestedDelta,
    },
    adjustment: {
      id: result.adjustment.id,
      status: result.adjustment.status,
      autoApproved: result.adjustment.autoApproved,
      actualDelta: result.adjustment.actualDelta,
      createdAt: result.adjustment.createdAt.toISOString(),
    },
  });
});
