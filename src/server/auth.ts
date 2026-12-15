import bcrypt from 'bcryptjs';
import { jwtVerify, SignJWT } from 'jose';
import { eq } from 'drizzle-orm';
import { getSettings } from '@/server/config';
import type { Db } from '@/server/db';
import { users, type UserRole } from '@/server/db/schema';

export interface AuthUser {
  userId: string;
  email: string;
  role: UserRole;
}

export const SESSION_COOKIE = 'omniads_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const verifyPassword = (password: string, hash: string) =>
  hash ? bcrypt.compare(password, hash) : Promise.resolve(false);

function secretKey() {
  const { AUTH_SECRET, JWT_SECRET, NODE_ENV } = getSettings();
  const secret = AUTH_SECRET || JWT_SECRET;
  if (!secret) {
    if (NODE_ENV === 'production') throw new Error('AUTH_SECRET is not set');
    return new TextEncoder().encode('dev-only-insecure-secret');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: AuthUser): Promise<string> {
  return new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

/** Verifies the session JWT and re-reads the user, so role changes and deleted users take effect at once. */
export async function getSessionUser(db: Db, token: string | undefined): Promise<AuthUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    const [row] = await db.select().from(users).where(eq(users.id, payload.sub));
    return row ? { userId: row.id, email: row.email, role: row.role } : null;
  } catch {
    return null;
  }
}

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  };
}

export const isAdminEmail = (email: string) =>
  getSettings()
    .ADMIN_EMAILS.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());

// Small in-memory throttle for failed logins (per email): 8 failures / 15 minutes.
const failures = new Map<string, { count: number; resetAt: number }>();
export function loginThrottled(email: string): boolean {
  const rec = failures.get(email);
  return !!rec && Date.now() < rec.resetAt && rec.count >= 8;
}
export function recordLoginFailure(email: string) {
  const rec = failures.get(email);
  if (!rec || Date.now() >= rec.resetAt) failures.set(email, { count: 1, resetAt: Date.now() + 15 * 60_000 });
  else rec.count += 1;
}
export function clearLoginFailures(email?: string) {
  if (email) failures.delete(email);
  else failures.clear();
}
