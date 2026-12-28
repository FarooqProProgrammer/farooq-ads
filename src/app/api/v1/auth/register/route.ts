import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { createSessionToken, hashPassword, isAdminEmail, sessionCookie } from '@/server/auth';
import { users } from '@/server/db/schema';
import { HttpError, parseBody, route } from '@/server/http';
import { registerSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

/** Creates an account and signs in. Only emails listed in ADMIN_EMAILS may register; they are ADMIN. */
export const POST = route(
  async ({ req, db }) => {
    const body = await parseBody(req, registerSchema);
    const email = body.email.toLowerCase();
    if (!isAdminEmail(email)) throw new HttpError(403, 'Registration is closed. Ask your administrator for access.');
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) throw new HttpError(409, 'An account with this email already exists');

    const [row] = await db
      .insert(users)
      .values({ email, passwordHash: await hashPassword(body.password), role: 'ADMIN' })
      .returning();
    const user = { userId: row.id, email: row.email, role: row.role };
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(sessionCookie(await createSessionToken(user)));
    return res;
  },
  { auth: 'public' },
);
