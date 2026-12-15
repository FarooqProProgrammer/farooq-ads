import { eq } from 'drizzle-orm';
import { recommendations } from '@/server/db/schema';
import { json, notFound, route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ db, params }) => {
  const [rec] = await db
    .update(recommendations)
    .set({ status: 'ARCHIVED' })
    .where(eq(recommendations.id, params.id))
    .returning({ id: recommendations.id });
  if (!rec) throw notFound('Recommendation');
  return json({ success: true, message: 'Recommendation archived' });
});
