/* Loads sample campaigns/products/recommendations: `pnpm db:seed`. Users are created on first Clerk sign-in. */
import { closeDb, getDb } from './index';
import { runFullSync } from '../services/data-sync';

async function main() {
  const db = await getDb();
  console.warn('Sync result:', await runFullSync(db));
  await closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
