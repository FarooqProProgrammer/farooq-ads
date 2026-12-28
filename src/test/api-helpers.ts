import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { getDb } from '@/server/db';
import { clearLoginFailures, createSessionToken, hashPassword, SESSION_COOKIE } from '@/server/auth';
import { users } from '@/server/db/schema';

// `never` for ctx so handlers with any specific params shape are assignable.
type Handler = (req: NextRequest, ctx: never) => Promise<Response> | Response;

interface CallOptions {
  method?: string;
  query?: string;
  body?: unknown;
  /** Session token to send as the auth cookie (see `signUp`); omit for an anonymous request. */
  token?: string;
  headers?: Record<string, string>;
  params?: Record<string, string>;
}

/** Invokes a Next.js route handler directly (no HTTP server needed). */
export async function call(handler: Handler, opts: CallOptions = {}) {
  const url = `http://localhost/api${opts.query ? `?${opts.query}` : ''}`;
  const req = new NextRequest(url, {
    method: opts.method ?? 'GET',
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { cookie: `${SESSION_COOKIE}=${opts.token}` } : {}),
      ...opts.headers,
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const res = await (handler as (r: NextRequest, c: unknown) => Promise<Response> | Response)(req, {
    params: Promise.resolve(opts.params ?? {}),
  });
  const text = await res.text();
  const setCookie = res.headers.get('set-cookie') ?? '';
  const session = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(setCookie)?.[1] ?? null;
  return { status: res.status, body: text ? JSON.parse(text) : null, session, setCookie };
}

/** Empties every table so tests don't share state. */
export async function resetDb() {
  const db = await getDb();
  clearLoginFailures();
  delete process.env.ADMIN_EMAILS;
  await db.execute(sql`
    TRUNCATE users, campaigns, products, sales, recommendations, recommendation_activities,
      automation_playbooks, tasks, ai_analyses, ai_analysis_outcomes, ai_analysis_feedback,
      ai_request_logs, feature_records, app_settings, budget_recommendations, budget_adjustments,
      clients, invoices, invoice_items, payments, invoice_counters
      RESTART IDENTITY CASCADE
  `);
}

/**
 * Creates an account; `token` is the session cookie value. Only ADMIN_EMAILS can register, so an
 * ADMIN goes through the real endpoint and a USER is inserted directly.
 */
export async function signUp(email: string, role: 'USER' | 'ADMIN' = 'USER') {
  if (role === 'USER') {
    const db = await getDb();
    const [row] = await db
      .insert(users)
      .values({ email, passwordHash: await hashPassword('password123') })
      .returning();
    return { token: await createSessionToken({ userId: row.id, email, role }), id: row.id };
  }
  const { POST } = await import('@/app/api/v1/auth/register/route');
  process.env.ADMIN_EMAILS = [process.env.ADMIN_EMAILS, email].filter(Boolean).join(',');
  const res = await call(POST, { method: 'POST', body: { email, password: 'password123' } });
  if (res.status !== 201) throw new Error(`signUp failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.session as string, id: res.body.user.userId as string };
}
