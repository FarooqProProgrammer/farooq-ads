import { healthPayload } from '@/server/services/health';
import { json } from '@/server/http';

export const dynamic = 'force-dynamic';

/** Docker/orchestrator health probe (does not touch the database). */
export function GET() {
  return json(healthPayload());
}
