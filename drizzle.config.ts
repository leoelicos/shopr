import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile();
} catch {
  /* no .env file */
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
  verbose: true,
});
