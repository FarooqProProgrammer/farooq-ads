import { and, desc, eq } from 'drizzle-orm';
import { tasks } from '@/server/db/schema';
import { json, parseQuery, route } from '@/server/http';
import { serializeTask } from '@/server/services/serializers';
import { taskListQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => {
  const q = parseQuery(req, taskListQuery);
  const filters = [q.status && eq(tasks.status, q.status), q.ownerId && eq(tasks.ownerId, q.ownerId)];
  const rows = await db
    .select()
    .from(tasks)
    .where(and(...filters.filter((f) => !!f)))
    .orderBy(desc(tasks.createdAt));
  return json(rows.map(serializeTask));
});
