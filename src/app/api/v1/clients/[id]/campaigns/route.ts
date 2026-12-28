import { asc, eq, inArray } from 'drizzle-orm';
import { campaigns } from '@/server/db/schema';
import { json, notFound, parseBody, route } from '@/server/http';
import { clientDetail, findClient } from '@/server/services/clients';
import { assignCampaignsSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type P = { id: string };

/** Every campaign with its current owner, for the assignment picker. */
export const GET = route<P>(async ({ db, params }) => {
  await findClient(db, params.id);
  return json(
    await db
      .select({ id: campaigns.id, name: campaigns.name, platform: campaigns.platform, clientId: campaigns.clientId })
      .from(campaigns)
      .orderBy(asc(campaigns.name)),
  );
});

/** Replaces the client's campaigns with exactly `campaignIds`. */
export const PUT = route<P>(async ({ req, db, params }) => {
  await findClient(db, params.id);
  const { campaignIds } = await parseBody(req, assignCampaignsSchema);
  const ids = [...new Set(campaignIds)];
  await db.transaction(async (tx) => {
    if (ids.length) {
      const found = await tx.select({ id: campaigns.id }).from(campaigns).where(inArray(campaigns.id, ids));
      if (found.length !== ids.length) throw notFound('Campaign');
    }
    await tx.update(campaigns).set({ clientId: null }).where(eq(campaigns.clientId, params.id));
    if (ids.length) await tx.update(campaigns).set({ clientId: params.id }).where(inArray(campaigns.id, ids));
  });
  return json(await clientDetail(db, params.id));
});
