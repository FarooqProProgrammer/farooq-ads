import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { getDb } from '@/server/db';

// `never` for ctx so handlers with any specific params shape are assignable.
type Handler = (req: NextRequest, ctx: never) => Promise<Response> | Response;

interface CallOptions {
  method?: string;
  query?: string;
  body?: unknown;
  token?: string;
  params?: Record<string, string>;
}

/** Invokes a Next.js route handler directly (no HTTP server needed). */
export async function call(handler: Handler, opts: CallOptions = {}) {
  const url = `http://localhost/api${opts.query ? `?${opts.query}` : ''}`;
  const req = new NextRequest(url, {
    method: opts.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const res = await (handler as (r: NextRequest, c: unknown) => Promise<Response> | Response)(req, {
    params: Promise.resolve(opts.params ?? {}),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

/** Empties every table so tests don't share state. */
export async function resetDb() {
  const db = await getDb();
  await db.execute(sql`
    TRUNCATE users, campaigns, products, sales, recommendations, recommendation_activities,
      automation_playbooks, tasks, ai_analyses, ai_analysis_outcomes, ai_analysis_feedback,
      ai_request_logs, feature_records, app_settings RESTART IDENTITY CASCADE
  `);
}
