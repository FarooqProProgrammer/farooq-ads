import { NextResponse, type NextRequest } from 'next/server';
import { ZodError, type ZodType } from 'zod';
import { verifyAuthHeader, type AuthUser } from '@/server/auth';
import { getDb, type Db } from '@/server/db';

/** Error carrying an HTTP status; rendered as `{ "detail": message }` (FastAPI-compatible). */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`);

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status });
}

export function errorResponse(err: unknown) {
  if (err instanceof HttpError) return json({ detail: err.message }, err.status);
  if (err instanceof ZodError) {
    return json(
      { detail: err.issues.map((i) => ({ loc: i.path, msg: i.message, type: i.code })) },
      422,
    );
  }
  console.error('Unhandled API error:', err);
  return json({ detail: 'Internal server error' }, 500);
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    raw = {};
  }
  return schema.parse(raw);
}

export function parseQuery<T>(req: NextRequest, schema: ZodType<T>): T {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams));
}

export interface HandlerContext<P extends Record<string, string>> {
  req: NextRequest;
  db: Db;
  params: P;
  user: AuthUser | null;
}

type RouteCtx<P> = { params: Promise<P> };

interface Options {
  /** 'user' (default) requires a valid token, 'admin' also requires the ADMIN role, 'public' skips auth. */
  auth?: 'public' | 'user' | 'admin';
}

/**
 * Wraps a route handler with auth, DB access, param resolution and uniform error handling.
 */
export function route<P extends Record<string, string> = Record<string, never>>(
  handler: (ctx: HandlerContext<P> & { user: AuthUser }) => Promise<Response> | Response,
  options?: Options & { auth?: 'user' | 'admin' },
): (req: NextRequest, ctx: RouteCtx<P>) => Promise<Response>;
export function route<P extends Record<string, string> = Record<string, never>>(
  handler: (ctx: HandlerContext<P>) => Promise<Response> | Response,
  options: Options & { auth: 'public' },
): (req: NextRequest, ctx: RouteCtx<P>) => Promise<Response>;
export function route<P extends Record<string, string>>(
  handler: (ctx: HandlerContext<P> & { user: AuthUser }) => Promise<Response> | Response,
  options: Options = {},
) {
  const auth = options.auth ?? 'user';
  return async (req: NextRequest, ctx: RouteCtx<P>): Promise<Response> => {
    try {
      const user = await verifyAuthHeader(req.headers.get('authorization'));
      if (auth !== 'public') {
        if (!req.headers.get('authorization')) throw new HttpError(401, 'Missing authorization token');
        if (!user) throw new HttpError(401, 'Invalid or expired token');
        if (auth === 'admin' && user.role !== 'ADMIN') throw new HttpError(403, 'Admin role required');
      }
      const db = await getDb();
      const params = (ctx?.params ? await ctx.params : {}) as P;
      return await handler({ req, db, params, user: user as AuthUser });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);
