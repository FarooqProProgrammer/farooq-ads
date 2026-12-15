/* Loads sample campaigns/products/recommendations and ensures a local admin exists: `pnpm db:seed`. */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { eq } from 'drizzle-orm';
import { hashPassword } from '../auth';
import { closeDb, getDb } from './index';
import { users } from './schema';
import { runFullSync } from '../services/data-sync';

/** Minimal `.env` loader so `tsx` scripts see the same vars as `next dev`. */
function loadDotEnv() {
  const path = resolve(process.cwd(), '.env');
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqAt = trimmed.indexOf('=');
    if (eqAt <= 0) continue;
    const key = trimmed.slice(0, eqAt).trim();
    let value = trimmed.slice(eqAt + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

async function ensureAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@omniads.io').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
  const db = await getDb();
  const passwordHash = await hashPassword(password);
  const [existing] = await db.select().from(users).where(eq(users.email, email));

  if (existing) {
    await db
      .update(users)
      .set({ role: 'ADMIN', passwordHash, isActive: true })
      .where(eq(users.id, existing.id));
    console.warn(`Admin updated: ${email} (password reset)`);
  } else {
    await db.insert(users).values({ email, passwordHash, role: 'ADMIN', isActive: true });
    console.warn(`Admin created: ${email}`);
  }

  console.warn(`Login with ${email} / ${password}`);
  return email;
}

async function main() {
  loadDotEnv();
  const adminEmail = await ensureAdmin();
  const db = await getDb();
  console.warn('Sync result:', await runFullSync(db));
  await closeDb();

  // Remind operators to keep ADMIN_EMAILS in sync for future registrations.
  const listed = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!listed.includes(adminEmail)) {
    console.warn(
      `Tip: set ADMIN_EMAILS=${adminEmail} in .env so re-registering this email stays ADMIN.`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
