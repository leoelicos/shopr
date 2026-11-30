import { describe, expect, it } from 'vitest';
import { cartItemsSchema, fieldErrors, formatPrice, loginSchema, signupSchema, slugify } from './validation';

describe('validation', () => {
  it('normalises email and accepts a valid signup', () => {
    const r = signupSchema.parse({
      firstName: ' Ada ',
      lastName: 'L',
      email: ' ADA@Example.com ',
      password: 'x'.repeat(10),
    });
    expect(r).toMatchObject({ firstName: 'Ada', email: 'ada@example.com' });
  });

  it('returns one readable message per field', () => {
    const r = signupSchema.safeParse({ firstName: '', lastName: '', email: 'nope', password: 'short' });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(fieldErrors(r.error)).toEqual({
      firstName: 'Enter your first name.',
      lastName: 'Enter your last name.',
      email: 'Enter a valid email address, like name@example.com.',
      password: 'Use at least 10 characters.',
    });
  });

  it('requires a password to log in', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });

  it('limits cart lines', () => {
    const id = '3f2a8c1e-5b7d-4e9a-8c6f-1d2e3f4a5b6c';
    expect(cartItemsSchema.safeParse([{ productId: id, quantity: 1 }]).success).toBe(true);
    expect(cartItemsSchema.safeParse([{ productId: id, quantity: 21 }]).success).toBe(false);
    expect(cartItemsSchema.safeParse([{ productId: 'nope', quantity: 1 }]).success).toBe(false);
    expect(cartItemsSchema.safeParse([]).success).toBe(false);
  });

  it('formats cents and slugs', () => {
    expect(formatPrice(1999)).toBe('$19.99');
    expect(slugify('Set of Wooden Spoons!')).toBe('set-of-wooden-spoons');
  });
});
