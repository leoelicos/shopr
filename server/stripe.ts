import { Stripe } from 'stripe';
import { env } from './env.js';

let client: Stripe | null | undefined;

/** Stripe client, or null when no key is configured (demo checkout). */
export function getStripe(): Stripe | null {
  if (client !== undefined) return client;
  const key = env().STRIPE_SECRET_KEY;
  client = key
    ? new Stripe(key, { appInfo: { name: 'shopr', url: 'https://github.com/leoelicos/shopr' } })
    : null;
  return client;
}

/** Test hook. */
export function setStripe(next: Stripe | null | undefined): void {
  client = next;
}
