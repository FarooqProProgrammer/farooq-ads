import { json, parseBody, route } from '@/server/http';
import { addPayment } from '@/server/services/invoices';
import { paymentSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const POST = route<{ id: string }>(async ({ req, db, params }) => json(await addPayment(db, params.id, await parseBody(req, paymentSchema)), 201));
