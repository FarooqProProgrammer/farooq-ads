import { eq } from 'drizzle-orm';
import { clients } from '@/server/db/schema';
import { json, parseBody, route } from '@/server/http';
import { clientDetail, findClient } from '@/server/services/clients';
import { clientSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type P = { id: string };

export const GET = route<P>(async ({ db, params }) => json(await clientDetail(db, params.id)));

export const PUT = route<P>(async ({ req, db, params }) => {
  await findClient(db, params.id);
  const body = await parseBody(req, clientSchema);
  const [row] = await db.update(clients).set(body).where(eq(clients.id, params.id)).returning();
  return json(row);
});
