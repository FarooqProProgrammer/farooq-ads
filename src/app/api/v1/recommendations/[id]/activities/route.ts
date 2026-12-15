import { desc, eq } from 'drizzle-orm';
import { recommendationActivities } from '@/server/db/schema';
import { json, route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async ({ db, params }) => {
  const rows = await db
    .select()
    .from(recommendationActivities)
    .where(eq(recommendationActivities.recommendationId, params.id))
    .orderBy(desc(recommendationActivities.createdAt));
  return json(rows);
});
