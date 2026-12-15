import { and, eq } from 'drizzle-orm';
import { aiAnalyses, aiAnalysisOutcomes } from '@/server/db/schema';
import { json, notFound, route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async ({ db, params, user }) => {
  const [analysis] = await db
    .select({ id: aiAnalyses.id })
    .from(aiAnalyses)
    .where(and(eq(aiAnalyses.id, params.id), eq(aiAnalyses.workspaceId, user.userId)));
  if (!analysis) throw notFound('Analysis');
  return json(await db.select().from(aiAnalysisOutcomes).where(eq(aiAnalysisOutcomes.analysisId, params.id)));
});
