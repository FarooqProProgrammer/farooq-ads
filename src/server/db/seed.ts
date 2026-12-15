/* Seeds an admin user plus sample campaigns/products/recommendations: `pnpm db:seed` */
import { eq } from 'drizzle-orm';
import { hashPassword } from '../auth';
import { closeDb, getDb } from './index';
import { users } from './schema';
import { runFullSync } from '../services/data-sync';

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (min 6 chars) to create the first admin user.');
  }
  if (password.length < 6) throw new Error('SEED_ADMIN_PASSWORD must be at least 6 characters.');

  const db = await getDb();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) {
    console.warn(`Admin ${email} already exists`);
  } else {
    await db.insert(users).values({ email, passwordHash: await hashPassword(password), role: 'ADMIN' });
    console.warn(`Created admin ${email}`);
  }
  console.warn('Sync result:', await runFullSync(db));
  await closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
