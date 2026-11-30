import { z } from 'zod';

const DEV_SECRET = 'dev-only-insecure-session-secret-change-me!!';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  SESSION_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  STRIPE_SECRET_KEY: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  STRIPE_WEBHOOK_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  APP_URL: z
    .url()
    .optional()
    .or(z.literal('').transform(() => undefined)),
  PORT: z.coerce.number().int().positive().default(3001),
});

export type Env = z.infer<typeof schema> & { SESSION_SECRET: string };

let cached: Env | undefined;

/** Validated, typed environment. Fails fast with a readable message in production. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.parse(process.env);
  const secret = parsed.SESSION_SECRET;
  if (parsed.NODE_ENV === 'production' && (!secret || secret.length < 32)) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters in production.');
  }
  if (parsed.STRIPE_SECRET_KEY && !/^(sk|rk)_(test|live)_/.test(parsed.STRIPE_SECRET_KEY)) {
    throw new Error('STRIPE_SECRET_KEY does not look like a Stripe secret key.');
  }
  cached = { ...parsed, SESSION_SECRET: secret ?? DEV_SECRET };
  return cached;
}

/** Test helper: forget the cached env so a test can change process.env. */
export function resetEnv(): void {
  cached = undefined;
}
