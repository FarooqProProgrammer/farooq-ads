import { and, eq } from 'drizzle-orm';
import { aiAnalyses, aiAnalysisFeedback } from '@/server/db/schema';
import { json, notFound, parseBody, route } from '@/server/http';
import { feedbackSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ req, db, params, user }) => {
  const body = await parseBody(req, feedbackSchema);
  // Only the analysis owner may leave feedback (also avoids an FK violation on unknown ids).
  const [analysis] = await db
    .select({ id: aiAnalyses.id })
    .from(aiAnalyses)
    .where(and(eq(aiAnalyses.id, params.id), eq(aiAnalyses.workspaceId, user.userId)));
  if (!analysis) throw notFound('Analysis');

  const [row] = await db
    .insert(aiAnalysisFeedback)
    .values({
      analysisId: params.id,
      userId: user.userId,
      rating: body.rating ?? null,
      helpful: body.helpful ?? null,
      comment: body.comment ?? null,
      feedbackType: body.feedbackType ?? null,
    })
    .returning();
  return json(row);
});
