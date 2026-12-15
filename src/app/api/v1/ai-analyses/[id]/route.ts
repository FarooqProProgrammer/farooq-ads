import { and, eq } from 'drizzle-orm';
import { aiAnalyses } from '@/server/db/schema';
import { json, notFound, route } from '@/server/http';
import { serializeAnalysis } from '@/server/services/serializers';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async ({ db, params, user }) => {
  const [item] = await db
    .select()
    .from(aiAnalyses)
    .where(and(eq(aiAnalyses.id, params.id), eq(aiAnalyses.workspaceId, user.userId)));
  if (!item) throw notFound('Analysis');
  return json(serializeAnalysis(item));
});
