import { json, route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(() =>
  json({
    insight:
      'Meta and Google campaigns are outperforming TikTok on ROAS. ' +
      'Consider shifting 15% of underperforming spend toward high-converting search & lookalike sets.',
    timestamp: new Date().toISOString(),
  }),
);
