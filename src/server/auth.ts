import bcrypt from 'bcryptjs';
import { jwtVerify, SignJWT } from 'jose';
import { getSettings } from '@/server/config';
import type { UserRole } from '@/server/db/schema';

export interface AuthUser {
  userId: string;
  email: string;
  role: UserRole;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

/** Accepts "7d", "12h", "30m", "45s" (default: 7 days) and returns seconds. */
export function parseExpiresIn(value: string): number {
  const match = /^(\d+)\s*([dhms])$/i.exec(value.trim());
  if (!match) return 7 * 86400;
  const n = Number(match[1]);
  return n * { d: 86400, h: 3600, m: 60, s: 1 }[match[2].toLowerCase() as 'd' | 'h' | 'm' | 's'];
}

const secretKey = () => new TextEncoder().encode(getSettings().JWT_SECRET);

export async function createAccessToken(user: AuthUser): Promise<string> {
  const { JWT_EXPIRES_IN } = getSettings();
  return new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.userId)
    .setIssuedAt()
    .setExpirationTime(`${parseExpiresIn(JWT_EXPIRES_IN)}s`)
    .sign(secretKey());
}

/** Returns the authenticated user for a `Bearer <jwt>` header, or null if missing/invalid. */
export async function verifyAuthHeader(header: string | null): Promise<AuthUser | null> {
  const token = header?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    return {
      userId: payload.sub,
      email: String(payload.email ?? ''),
      role: payload.role === 'ADMIN' ? 'ADMIN' : 'USER',
    };
  } catch {
    return null;
  }
}
