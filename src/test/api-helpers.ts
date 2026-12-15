import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { getDb } from '@/server/db';
import { clearAuthCache } from '@/server/auth';

type ClerkGlobals = { __clerkUserId: string | null; __clerkUsers: Map<string, unknown> };
const g = globalThis as unknown as ClerkGlobals;

// `never` for ctx so handlers with any specific params shape are assignable.
type Handler = (req: NextRequest, ctx: never) => Promise<Response> | Response;

interface CallOptions {
  method?: string;
  query?: string;
  body?: unknown;
  /** Clerk user id to act as (see `signUp`); omit for an anonymous request. */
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
  g.__clerkUserId = opts.token ?? null;
  const res = await (handler as (r: NextRequest, c: unknown) => Promise<Response> | Response)(req, {
    params: Promise.resolve(opts.params ?? {}),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

/** Empties every table so tests don't share state. */
export async function resetDb() {
  const db = await getDb();
  clearAuthCache();
  await db.execute(sql`
    TRUNCATE users, campaigns, products, sales, recommendations, recommendation_activities,
      automation_playbooks, tasks, ai_analyses, ai_analysis_outcomes, ai_analysis_feedback,
      ai_request_logs, feature_records, app_settings RESTART IDENTITY CASCADE
  `);
}

/** Adds a fake Clerk user and returns its Clerk id (used as `token`) plus the local user id. */
export async function signUp(email: string, role: 'USER' | 'ADMIN' = 'USER') {
  const token = `user_${email.replace(/[^a-z0-9]/gi, '_')}`;
  g.__clerkUsers.set(token, {
    id: token,
    primaryEmailAddressId: 'e1',
    emailAddresses: [{ id: 'e1', emailAddress: email }],
    publicMetadata: role === 'ADMIN' ? { role: 'ADMIN' } : {},
  });
  const me = (await import('@/app/api/v1/auth/me/route')).GET;
  const res = await call(me, { token });
  return { token, id: res.body.userId as string };
}
