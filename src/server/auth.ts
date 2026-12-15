import { auth, clerkClient } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { getSettings } from '@/server/config';
import type { Db } from '@/server/db';
import { users, type UserRole } from '@/server/db/schema';

export interface AuthUser {
  userId: string;
  email: string;
  role: UserRole;
}

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { expiresAt: number; user: AuthUser }>();

export function clearAuthCache() {
  cache.clear();
}

/**
 * Resolves the signed-in Clerk user to the local `users` row (created on first sight).
 * Role is ADMIN when Clerk publicMetadata.role is "ADMIN" or the email is listed in ADMIN_EMAILS.
 */
export async function getAuthUser(db: Db): Promise<AuthUser | null> {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const hit = cache.get(clerkId);
  if (hit && hit.expiresAt > Date.now()) return hit.user;

  const client = await clerkClient();
  const cu = await client.users.getUser(clerkId);
  const primary = cu.emailAddresses.find((e) => e.id === cu.primaryEmailAddressId) ?? cu.emailAddresses[0];
  if (!primary) return null;
  const email = primary.emailAddress.toLowerCase();

  const adminEmails = getSettings()
    .ADMIN_EMAILS.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const role: UserRole = cu.publicMetadata?.role === 'ADMIN' || adminEmails.includes(email) ? 'ADMIN' : 'USER';

  const [byClerk] = await db.select().from(users).where(eq(users.clerkUserId, clerkId));
  let row = byClerk;
  if (!row) {
    // Link a pre-existing row with the same email, otherwise create one.
    const [byEmail] = await db.select().from(users).where(eq(users.email, email));
    if (byEmail) {
      [row] = await db.update(users).set({ clerkUserId: clerkId, email, role }).where(eq(users.id, byEmail.id)).returning();
    } else {
      [row] = await db.insert(users).values({ clerkUserId: clerkId, email, role }).returning();
    }
  } else if (row.role !== role || row.email !== email) {
    [row] = await db.update(users).set({ role, email }).where(eq(users.id, row.id)).returning();
  }

  const user: AuthUser = { userId: row.id, email: row.email, role: row.role };
  cache.set(clerkId, { expiresAt: Date.now() + CACHE_TTL_MS, user });
  return user;
}
