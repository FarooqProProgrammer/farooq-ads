import { clients } from '@/server/db/schema';
import { json, parseBody, route } from '@/server/http';
import { listClients } from '@/server/services/clients';
import { clientSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ db }) => json(await listClients(db)));

export const POST = route(async ({ req, db }) => {
  const body = await parseBody(req, clientSchema);
  const [row] = await db.insert(clients).values(body).returning();
  return json(row, 201);
});
