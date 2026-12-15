import { eq } from 'drizzle-orm';
import { createAccessToken, verifyPassword } from '@/server/auth';
import { users } from '@/server/db/schema';
import { HttpError, json, parseBody, route } from '@/server/http';
import { serializeUser } from '@/server/services/serializers';
import { loginSchema } from '@/server/validation';

export const dynamic = 'force-dynamic';

export const POST = route(
  async ({ req, db }) => {
    const body = await parseBody(req, loginSchema);
    const [user] = await db.select().from(users).where(eq(users.email, body.email.toLowerCase()));
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new HttpError(401, 'Invalid credentials');
    }
    const token = await createAccessToken({ userId: user.id, email: user.email, role: user.role });
    return json({ access_token: token, user: serializeUser(user) });
  },
  { auth: 'public' },
);
