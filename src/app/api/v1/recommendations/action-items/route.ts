import { desc, eq } from 'drizzle-orm';
import { recommendations } from '@/server/db/schema';
import { json, route } from '@/server/http';
import { serializeRecommendation } from '@/server/services/serializers';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => {
  const rows = await db
    .select()
    .from(recommendations)
    .where(eq(recommendations.status, 'NEW'))
    .orderBy(desc(recommendations.createdAt));
  return json(rows.map(serializeRecommendation));
});
