import { eq } from 'drizzle-orm';
import { createAccessToken, hashPassword } from '@/server/auth';
import { users } from '@/server/db/schema';
import { HttpError, json, parseBody, route } from '@/server/http';
import { serializeUser } from '@/server/services/serializers';
import { registerSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const POST = route(
  async ({ req, db }) => {
    const body = await parseBody(req, registerSchema);
    const email = body.email.toLowerCase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) throw new HttpError(409, 'User with this email already exists');

    const [user] = await db
      .insert(users)
      .values({ email, passwordHash: await hashPassword(body.password), role: body.role })
      .returning();
    const token = await createAccessToken({ userId: user.id, email: user.email, role: user.role });
    return json({ access_token: token, user: serializeUser(user) }, 201);
  },
  { auth: 'public' },
);
