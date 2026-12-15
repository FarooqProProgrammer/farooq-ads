import path from 'node:path';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { getSettings } from '@/server/config';
import * as schema from './schema';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

interface DbHandle {
  db: Db;
  close: () => Promise<void>;
}

const MIGRATIONS_FOLDER = () => path.join(process.cwd(), 'drizzle');

async function createHandle(): Promise<DbHandle> {
  const settings = getSettings();

  if (settings.DB_DRIVER === 'pglite') {
    // In-memory Postgres (WASM) - used by the test-suite and for zero-setup local demos.
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle } = await import('drizzle-orm/pglite');
    const { migrate } = await import('drizzle-orm/pglite/migrator');
    const client = new PGlite();
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER() });
    return { db: db as unknown as Db, close: () => client.close() };
  }

  const postgres = (await import('postgres')).default;
  const { drizzle } = await import('drizzle-orm/postgres-js');
  // Neon's pooled endpoints (PgBouncer, transaction mode) don't support prepared statements.
  const pooled = /-pooler\./.test(settings.databaseUrl);
  const client = postgres(settings.databaseUrl, { max: pooled ? 5 : 10, prepare: !pooled });
  const db = drizzle(client, { schema });
  if (settings.AUTO_MIGRATE) {
    const { migrate } = await import('drizzle-orm/postgres-js/migrator');
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER() });
  }
  return { db: db as unknown as Db, close: () => client.end() };
}

const globalForDb = globalThis as unknown as { __omniadsDb?: Promise<DbHandle> };

/** Lazily creates (and migrates) the shared database connection. */
export async function getDb(): Promise<Db> {
  globalForDb.__omniadsDb ??= createHandle().catch((err) => {
    globalForDb.__omniadsDb = undefined; // allow retry on the next request
    throw err;
  });
  return (await globalForDb.__omniadsDb).db;
}

export async function closeDb(): Promise<void> {
  const pending = globalForDb.__omniadsDb;
  globalForDb.__omniadsDb = undefined;
  if (pending) await (await pending).close();
}

export { schema };
