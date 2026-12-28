import { json, route } from '@/server/http';
import { voidInvoice } from '@/server/services/invoices';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ db, params }) => json(await voidInvoice(db, params.id)));
