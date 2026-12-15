import { and, desc, eq, gte, ilike, lte, or } from 'drizzle-orm';
import { aiAnalyses } from '@/server/db/schema';
import { json, parseBody, route } from '@/server/http';
import { serializeAnalysis } from '@/server/services/serializers';
import { searchAnalysesSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export const POST = route(async ({ req, db, user }) => {
  const body = await parseBody(req, searchAnalysesSchema);
  const like = body.query ? `%${escapeLike(body.query)}%` : null;
  const rows = await db
    .select()
    .from(aiAnalyses)
    .where(
      and(
        eq(aiAnalyses.workspaceId, user.userId),
        body.analysisType ? eq(aiAnalyses.analysisType, body.analysisType) : undefined,
        body.startDate ? gte(aiAnalyses.createdAt, body.startDate) : undefined,
        body.endDate ? lte(aiAnalyses.createdAt, body.endDate) : undefined,
        like ? or(ilike(aiAnalyses.prompt, like), ilike(aiAnalyses.response, like)) : undefined,
      ),
    )
    .orderBy(desc(aiAnalyses.createdAt))
    .limit(body.limit)
    .offset(body.offset);
  return json(rows.map(serializeAnalysis));
});
