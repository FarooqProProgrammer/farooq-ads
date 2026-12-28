import { json, route } from '@/server/http';
import { sendInvoice } from '@/server/services/invoices';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ db, params }) => json(await sendInvoice(db, params.id)));
