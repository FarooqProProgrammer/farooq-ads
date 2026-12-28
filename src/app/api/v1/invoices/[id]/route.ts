import { json, parseBody, route } from '@/server/http';
import { invoiceDetail, updateDraft } from '@/server/services/invoices';
import { updateInvoiceSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

type P = { id: string };

export const GET = route<P>(async ({ db, params }) => json(await invoiceDetail(db, params.id)));

export const PUT = route<P>(async ({ req, db, params }) => json(await updateDraft(db, params.id, await parseBody(req, updateInvoiceSchema))));
