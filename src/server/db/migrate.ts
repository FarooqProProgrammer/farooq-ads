/* Standalone migration runner: `pnpm db:migrate` */
import path from 'node:path';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { getSettings } from '../config';

async function main() {
  const client = postgres(getSettings().databaseUrl, { max: 1 });
  await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), 'drizzle') });
  await client.end();
  console.warn('Migrations applied');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
