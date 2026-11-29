/**
 * Stripe webhook: records the order when `checkout.session.completed` (or
 * `checkout.session.async_payment_succeeded`) arrives, so the order exists even
 * if the shopper never returns to /success. Signature-verified; idempotent.
 */
import { fulfilCheckoutSession } from './checkout.js';
import { connectDb } from './db.js';
import { env } from './env.js';
import { getStripe } from './stripe.js';

const HANDLED = new Set(['checkout.session.completed', 'checkout.session.async_payment_succeeded']);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export async function handleStripeWebhook(request: Request): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const stripe = getStripe();
  const secret = env().STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return json(503, { error: 'Stripe webhooks are not configured.' });

  const signature = request.headers.get('stripe-signature');
  if (!signature) return json(400, { error: 'Missing Stripe-Signature header.' });

  // Verify against the exact raw bytes Stripe signed.
  const payload = await request.text();
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(payload, signature, secret);
  } catch {
    return json(400, { error: 'Invalid signature.' });
  }

  if (HANDLED.has(event.type)) {
    const session = event.data.object as { id: string; object: string };
    if (session.object === 'checkout.session') {
      await connectDb();
      // Re-fetches the session from Stripe, so only trusted, paid data is recorded.
      await fulfilCheckoutSession(session.id);
    }
  }
  return json(200, { received: true });
}
