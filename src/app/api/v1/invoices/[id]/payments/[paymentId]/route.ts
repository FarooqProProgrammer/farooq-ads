import { json, route } from '@/server/http';
import { removePayment } from '@/server/services/invoices';

export const dynamic = 'force-dynamic';

export const DELETE = route<{ id: string; paymentId: string }>(async ({ db, params }) => json(await removePayment(db, params.id, params.paymentId)));
