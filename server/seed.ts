/**
 * Seed the database at DATABASE_URL (run `npm run db:migrate` first).
 * This WIPES every table, so it refuses to run when real shoppers exist unless
 * you pass --force.
 */
import { notInArray } from 'drizzle-orm';

try {
  process.loadEnvFile();
} catch {
  /* no .env file */
}

const { env } = await import('./env.js');
const { connectDb, disconnectDb, schema } = await import('./db.js');
const { demoUsers, seedDatabase } = await import('./seed-data.js');

if (!env().DATABASE_URL) {
  console.error(
    'Set DATABASE_URL to seed a real database. (Dev without it already uses a seeded in-memory Postgres.)',
  );
  process.exit(1);
}

const db = await connectDb();
const others = await db
  .select({ id: schema.users.id })
  .from(schema.users)
  .where(
    notInArray(
      schema.users.email,
      demoUsers.map((u) => u.email),
    ),
  )
  .limit(1);
if (others.length > 0 && !process.argv.includes('--force')) {
  console.error('This database has real user accounts. Re-run with --force to wipe and reseed it anyway.');
  await disconnectDb();
  process.exit(1);
}

await seedDatabase(db);
console.info('Seeded categories, products, demo users and a demo order.');
await disconnectDb();
