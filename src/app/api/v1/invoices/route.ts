import { json, parseBody, parseQuery, route } from '@/server/http';
import { createDraft, listInvoices } from '@/server/services/invoices';
import { createInvoiceSchema, invoiceListQuery } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const GET = route(async ({ req, db }) => json(await listInvoices(db, parseQuery(req, invoiceListQuery).clientId)));

export const POST = route(async ({ req, db }) => json(await createDraft(db, (await parseBody(req, createInvoiceSchema)).clientId), 201));
