import { desc, eq } from 'drizzle-orm';
import { featureRecords } from '@/server/db/schema';
import { HttpError, json, parseBody, route } from '@/server/http';
import { isFeatureSlug } from '@/server/features';
import { serializeFeature } from '@/server/services/serializers';
import { featureCreateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type P = { feature: string };
const assertFeature = (slug: string) => {
  if (!isFeatureSlug(slug)) throw new HttpError(404, 'Not Found');
  return slug;
};

export const GET = route<P>(async ({ db, params }) => {
  const slug = assertFeature(params.feature);
  const rows = await db
    .select()
    .from(featureRecords)
    .where(eq(featureRecords.featureSlug, slug))
    .orderBy(desc(featureRecords.createdAt));
  return json(rows.map(serializeFeature));
});

export const POST = route<P>(async ({ req, db, params }) => {
  const slug = assertFeature(params.feature);
  const body = await parseBody(req, featureCreateSchema);
  const [row] = await db
    .insert(featureRecords)
    .values({
      featureSlug: slug,
      name: body.name,
      config: body.config ?? null,
      results: body.results ?? null,
      isActive: body.isActive,
    })
    .returning();
  return json(serializeFeature(row), 201);
});
