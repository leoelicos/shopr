import mongoose from 'mongoose';
import { env } from './env.js';
import { seedDatabase } from './seed-data.js';

type Cache = { conn?: Promise<typeof mongoose>; stop?: () => Promise<void> };
const globalCache = globalThis as typeof globalThis & { __shoprDb?: Cache };
const cache: Cache = (globalCache.__shoprDb ??= {});

mongoose.set('strictQuery', true);

/**
 * Connect once per process (and once per warm serverless instance).
 * Without MONGODB_URI outside production, boots a seeded in-memory MongoDB so
 * `npm run dev`, the test suite and the e2e suite need zero setup.
 */
export function connectDb(): Promise<typeof mongoose> {
  cache.conn ??= (async () => {
    const { MONGODB_URI, NODE_ENV } = env();
    if (MONGODB_URI) {
      return mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    }
    if (NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is required in production.');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const memory = await MongoMemoryServer.create();
    cache.stop = async () => {
      await memory.stop();
    };
    const conn = await mongoose.connect(memory.getUri('shopr'));
    await seedDatabase();
    if (NODE_ENV !== 'test') console.info(`[db] in-memory MongoDB ready (seeded) at ${memory.getUri()}`);
    return conn;
  })().catch((error: unknown) => {
    cache.conn = undefined;
    throw error;
  });
  return cache.conn;
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  await cache.stop?.();
  cache.conn = undefined;
  cache.stop = undefined;
}
