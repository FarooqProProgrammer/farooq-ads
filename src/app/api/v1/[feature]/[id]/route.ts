import { and, eq } from 'drizzle-orm';
import type { NextRequest } from 'next/server';
import { featureRecords } from '@/server/db/schema';
import { HttpError, json, notFound, parseBody, route, type HandlerContext } from '@/server/http';
import { isFeatureSlug } from '@/server/features';
import { serializeFeature } from '@/server/services/serializers';
import { featureUpdateSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type P = { feature: string; id: string };

const where = (p: P) => {
  if (!isFeatureSlug(p.feature)) throw new HttpError(404, 'Not Found');
  return and(eq(featureRecords.id, p.id), eq(featureRecords.featureSlug, p.feature));
};

export const GET = route<P>(async ({ db, params }) => {
  const [row] = await db.select().from(featureRecords).where(where(params));
  if (!row) throw notFound('Item');
  return json(serializeFeature(row));
});

async function update({ req, db, params }: HandlerContext<P> & { req: NextRequest }) {
  const cond = where(params);
  const body = await parseBody(req, featureUpdateSchema);
  const patch: Partial<typeof featureRecords.$inferInsert> = {};
  if (body.name != null) patch.name = body.name;
  if (body.config != null) patch.config = body.config;
  if (body.results != null) patch.results = body.results;
  if (body.isActive != null) patch.isActive = body.isActive;

  const [existing] = await db.select().from(featureRecords).where(cond);
  if (!existing) throw notFound('Item');
  const [row] = Object.keys(patch).length
    ? await db.update(featureRecords).set(patch).where(cond).returning()
    : [existing];
  return json(serializeFeature(row));
}

export const PUT = route<P>(update);
export const PATCH = route<P>(update);

export const DELETE = route<P>(async ({ db, params }) => {
  const [row] = await db.delete(featureRecords).where(where(params)).returning({ id: featureRecords.id });
  if (!row) throw notFound('Item');
  return json({ success: true, deletedId: params.id });
});
