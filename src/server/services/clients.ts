import { asc, eq } from 'drizzle-orm';
import type { Db } from '@/server/db';
import { campaigns, clients } from '@/server/db/schema';
import { notFound } from '@/server/http';
import { serializeCampaignRow } from './dashboard';

export async function findClient(db: Db, id: string) {
  const [row] = await db.select().from(clients).where(eq(clients.id, id));
  if (!row) throw notFound('Client');
  return row;
}

export const listClients = (db: Db) => db.select().from(clients).orderBy(asc(clients.name));

/** A client with its campaigns and the spend recorded on them so far. */
export async function clientDetail(db: Db, id: string) {
  const client = await findClient(db, id);
  const rows = await db.select().from(campaigns).where(eq(campaigns.clientId, id)).orderBy(asc(campaigns.name));
  const sum = (pick: (c: (typeof rows)[number]) => number) => Math.round(rows.reduce((s, c) => s + pick(c), 0) * 100) / 100;
  return {
    ...client,
    campaigns: rows.map(serializeCampaignRow),
    spent: sum((c) => c.spent),
    revenue: sum((c) => c.revenue),
  };
}
