import { eq } from 'drizzle-orm';
import { recommendations } from '@/server/db/schema';
import { json, notFound, parseBody, route } from '@/server/http';
import { serializeRecommendation } from '@/server/services/serializers';
import { setPrioritySchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const PUT = route<{ id: string }>(async ({ req, db, params }) => {
  const body = await parseBody(req, setPrioritySchema);
  const [rec] = await db
    .update(recommendations)
    .set({ priority: body.priority })
    .where(eq(recommendations.id, params.id))
    .returning();
  if (!rec) throw notFound('Recommendation');
  return json(serializeRecommendation(rec));
});
