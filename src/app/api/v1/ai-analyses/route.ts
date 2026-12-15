import { desc, eq } from 'drizzle-orm';
import { aiAnalyses } from '@/server/db/schema';
import { json, parseQuery, route } from '@/server/http';
import { serializeAnalysis } from '@/server/services/serializers';
import { listAnalysesQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db, user }) => {
  const { limit, offset } = parseQuery(req, listAnalysesQuery);
  const rows = await db
    .select()
    .from(aiAnalyses)
    .where(eq(aiAnalyses.workspaceId, user.userId))
    .orderBy(desc(aiAnalyses.createdAt))
    .limit(limit)
    .offset(offset);
  return json(rows.map(serializeAnalysis));
});
