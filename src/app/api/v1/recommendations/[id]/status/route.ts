import { eq } from 'drizzle-orm';
import { recommendationActivities, recommendations } from '@/server/db/schema';
import { json, notFound, parseBody, route } from '@/server/http';
import { serializeRecommendation } from '@/server/services/serializers';
import { updateStatusSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const PUT = route<{ id: string }>(async ({ req, db, params }) => {
  const body = await parseBody(req, updateStatusSchema);
  const [current] = await db.select().from(recommendations).where(eq(recommendations.id, params.id));
  if (!current) throw notFound('Recommendation');

  const updated = await db.transaction(async (tx) => {
    const [rec] = await tx
      .update(recommendations)
      .set({ status: body.status })
      .where(eq(recommendations.id, params.id))
      .returning();
    await tx.insert(recommendationActivities).values({
      recommendationId: params.id,
      actorId: body.userId,
      fromStatus: current.status,
      toStatus: body.status,
      notes: body.notes ?? null,
    });
    return rec;
  });
  return json(serializeRecommendation(updated));
});
