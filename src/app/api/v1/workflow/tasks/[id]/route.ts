import { eq } from 'drizzle-orm';
import { tasks } from '@/server/db/schema';
import { json, notFound, parseBody, route } from '@/server/http';
import { serializeTask } from '@/server/services/serializers';
import { updateTaskSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const PUT = route<{ id: string }>(async ({ req, db, params }) => {
  const body = await parseBody(req, updateTaskSchema);
  const [task] = await db.select().from(tasks).where(eq(tasks.id, params.id));
  if (!task) throw notFound('Task');

  const patch: Partial<typeof tasks.$inferInsert> = {};
  if (body.status != null) {
    patch.status = body.status;
    if (body.status === 'DONE' && !task.completedAt) patch.completedAt = new Date();
  }
  if (body.title != null) patch.title = body.title;
  if (body.description != null) patch.description = body.description;
  if (body.ownerId != null) patch.ownerId = body.ownerId;
  if (body.dueDate != null) patch.dueDate = body.dueDate;

  const [updated] = Object.keys(patch).length
    ? await db.update(tasks).set(patch).where(eq(tasks.id, params.id)).returning()
    : [task];
  return json(serializeTask(updated));
});
