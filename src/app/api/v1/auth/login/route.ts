import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import {
  clearLoginFailures,
  createSessionToken,
  loginThrottled,
  recordLoginFailure,
  sessionCookie,
  verifyPassword,
} from '@/server/auth';
import { users } from '@/server/db/schema';
import { HttpError, parseBody, route } from '@/server/http';
import { loginSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const POST = route(
  async ({ req, db }) => {
    const body = await parseBody(req, loginSchema);
    const email = body.email.toLowerCase();
    if (loginThrottled(email)) throw new HttpError(429, 'Too many failed attempts. Try again in a few minutes.');

    const [row] = await db.select().from(users).where(eq(users.email, email));
    // Same message for unknown email and wrong password.
    if (!row || !(await verifyPassword(body.password, row.passwordHash))) {
      recordLoginFailure(email);
      throw new HttpError(401, 'Invalid email or password');
    }
    clearLoginFailures(email);
    const user = { userId: row.id, email: row.email, role: row.role };
    const res = NextResponse.json({ user });
    res.cookies.set(sessionCookie(await createSessionToken(user)));
    return res;
  },
  { auth: 'public' },
);
