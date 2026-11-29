import { connectDb, disconnectDb } from './db.js';
import { env } from './env.js';
import { seedDatabase } from './seed-data.js';

if (!env().MONGODB_URI) {
  console.error(
    'Set MONGODB_URI to seed a real database. (Dev without it already uses a seeded in-memory DB.)',
  );
  process.exit(1);
}

await connectDb();
await seedDatabase();
console.info('Seeded categories, products and demo users.');
await disconnectDb();
