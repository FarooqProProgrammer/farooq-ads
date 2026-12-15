import { route, json } from '@/server/http';
import { runFullSync } from '@/server/services/data-sync';

export const dynamic = 'force-dynamic';

export const POST = route(
  async ({ db }) => {
    const timestamp = new Date().toISOString();
    try {
      const stats = await runFullSync(db);
      return json({ success: true, message: 'Data sync completed successfully', stats, timestamp });
    } catch (err) {
      return json({
        success: false,
        message: 'Data sync failed',
        error: err instanceof Error ? err.message : String(err),
        timestamp,
      });
    }
  },
  { auth: 'admin' },
);
