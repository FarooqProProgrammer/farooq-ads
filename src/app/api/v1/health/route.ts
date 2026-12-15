import { route, json } from '@/server/http';
import { healthPayload } from '@/server/services/health';

export const dynamic = 'force-dynamic';

export const GET = route(() => json(healthPayload()), { auth: 'public' });
