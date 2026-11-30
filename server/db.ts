import { resolve } from 'node:path';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { env } from './env.js';
import * as schema from './db/schema.js';

export { schema };
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

type Cache = { db?: Promise<Db>; close?: () => Promise<void> };
const globalCache = globalThis as typeof globalThis & { __shoprDb?: Cache };
const cache: Cache = (globalCache.__shoprDb ??= {});

export const MIGRATIONS = resolve(import.meta.dirname, '../drizzle');

/**
 * Connect once per process (and once per warm serverless instance).
 *
 * - With DATABASE_URL: a node-postgres pool (use Neon's *pooled* connection string),
 *   registered with Vercel Fluid compute so idle clients close before suspension.
 * - Without it, outside production: an in-memory PGlite Postgres, migrated and seeded,
 *   so `npm run dev`, the unit/API tests and the e2e suite need zero setup.
 */
export function connectDb(): Promise<Db> {
  cache.db ??= (async (): Promise<Db> => {
    const { DATABASE_URL, NODE_ENV } = env();
    if (DATABASE_URL) {
      const [{ Pool }, { drizzle }, { attachDatabasePool }] = await Promise.all([
        import('pg'),
        import('drizzle-orm/node-postgres'),
        import('@vercel/functions'),
      ]);
      const pool = new Pool({ connectionString: DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 });
      attachDatabasePool(pool);
      cache.close = () => pool.end();
      return drizzle(pool, { schema, casing: 'snake_case' });
    }
    if (NODE_ENV === 'production') throw new Error('DATABASE_URL is required in production.');

    const [{ PGlite }, { drizzle }, { migrate }, { seedDatabase }] = await Promise.all([
      import('@electric-sql/pglite'),
      import('drizzle-orm/pglite'),
      import('drizzle-orm/pglite/migrator'),
      import('./seed-data.js'),
    ]);
    const client = new PGlite();
    const db = drizzle(client, { schema, casing: 'snake_case' });
    await migrate(db, { migrationsFolder: MIGRATIONS });
    await seedDatabase(db);
    cache.close = () => client.close();
    if (NODE_ENV !== 'test') console.info('[db] in-memory Postgres (PGlite) ready: migrated and seeded');
    return db;
  })().catch((error: unknown) => {
    cache.db = undefined;
    throw error;
  });
  return cache.db;
}

export async function disconnectDb(): Promise<void> {
  await cache.close?.();
  cache.db = undefined;
  cache.close = undefined;
}
