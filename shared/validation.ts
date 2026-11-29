import { z } from 'zod';
import { MAX_QTY_PER_LINE } from './constants.js';

export { formatPrice, MAX_QTY_PER_LINE, slugify } from './constants.js';

/** Shared between the browser (instant feedback) and the API (source of truth). */

/** Trim and lowercase *before* checking the format, so " Ada@Example.com " is accepted. */
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address, like name@example.com.' }));

export const password = z
  .string()
  .min(10, { error: 'Use at least 10 characters.' })
  .max(128, { error: 'Use 128 characters or fewer.' });

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `Enter your ${label}.` })
    .max(60, { error: `Keep your ${label} under 60 characters.` });

export const signupSchema = z.object({
  firstName: name('first name'),
  lastName: name('last name'),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: 'Enter your password.' }),
});

export const cartItemsSchema = z
  .array(
    z.object({
      productId: z.string().regex(/^[a-f\d]{24}$/i, { error: 'Unknown product.' }),
      quantity: z.int().min(1).max(MAX_QTY_PER_LINE),
    }),
  )
  .min(1, { error: 'Your cart is empty.' })
  .max(50);

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Flatten a zod error into `{ field: firstMessage }` for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    out[key] ??= issue.message;
  }
  return out;
}
