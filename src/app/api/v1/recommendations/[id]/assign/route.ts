import { eq } from 'drizzle-orm';
import { recommendationActivities, recommendations } from '@/server/db/schema';
import { json, notFound, parseBody, route } from '@/server/http';
import { serializeRecommendation } from '@/server/services/serializers';
import { assignOwnerSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ req, db, params }) => {
  const body = await parseBody(req, assignOwnerSchema);
  const [current] = await db.select().from(recommendations).where(eq(recommendations.id, params.id));
  if (!current) throw notFound('Recommendation');

  const updated = await db.transaction(async (tx) => {
    const [rec] = await tx
      .update(recommendations)
      .set({ ownerId: body.ownerId, status: 'IN_PROGRESS', ...(body.dueDate ? { dueDate: body.dueDate } : {}) })
      .where(eq(recommendations.id, params.id))
      .returning();
    await tx.insert(recommendationActivities).values({
      recommendationId: params.id,
      actorId: body.ownerId,
      fromStatus: current.status,
      toStatus: 'IN_PROGRESS',
      notes: 'Assigned owner',
      changes: { ownerId: body.ownerId, dueDate: body.dueDate ?? null },
    });
    return rec;
  });
  return json(serializeRecommendation(updated));
});
