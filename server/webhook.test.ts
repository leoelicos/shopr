import { Stripe } from 'stripe';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectDb, disconnectDb } from './db.js';
import { resetEnv } from './env.js';
import { seedDatabase } from './seed-data.js';
import { createUser, getProduct, ordersFor } from './test-db.js';
import { setStripe } from './stripe.js';
import { handleStripeWebhook } from './webhook.js';

const SECRET = 'whsec_test_secret_for_unit_tests_only';
const stripe = new Stripe('sk_test_dummy_not_a_real_key');

function signed(event: unknown, secret = SECRET) {
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return new Request('http://localhost/api/stripe-webhook', {
    method: 'POST',
    headers: { 'stripe-signature': header, 'content-type': 'application/json' },
    body: payload,
  });
}

const event = (sessionId: string) => ({
  id: 'evt_1',
  object: 'event',
  type: 'checkout.session.completed',
  data: { object: { id: sessionId, object: 'checkout.session' } },
});

let userId = '';
let productId = '';
let startStock = 0;

beforeAll(async () => {
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  resetEnv();
  await connectDb();
  setStripe(stripe);
});
afterAll(async () => {
  delete process.env.STRIPE_WEBHOOK_SECRET;
  resetEnv();
  setStripe(undefined);
  await disconnectDb();
});
beforeEach(async () => {
  vi.restoreAllMocks();
  await seedDatabase(await connectDb());
  userId = await createUser('wh@example.com');
  const product = await getProduct('camera');
  productId = product.id;
  startStock = product.quantity;

  vi.spyOn(stripe.checkout.sessions, 'retrieve').mockResolvedValue({
    id: 'cs_test_1',
    client_reference_id: userId,
    payment_status: 'paid',
  } as never);
  vi.spyOn(stripe.checkout.sessions, 'listLineItems').mockResolvedValue({
    data: [{ quantity: 2, price: { unit_amount: 39999, product: { metadata: { productId } } } }],
  } as never);
});

describe('Stripe webhook', () => {
  it('rejects a bad signature', async () => {
    const res = await handleStripeWebhook(signed(event('cs_test_1'), 'whsec_wrong'));
    expect(res.status).toBe(400);
    expect(await ordersFor(userId)).toEqual([]);
  });

  it('rejects a missing signature', async () => {
    const res = await handleStripeWebhook(
      new Request('http://localhost/api/stripe-webhook', { method: 'POST', body: '{}' }),
    );
    expect(res.status).toBe(400);
  });

  it('records the order once, even when Stripe retries', async () => {
    expect((await handleStripeWebhook(signed(event('cs_test_1')))).status).toBe(200);
    expect((await handleStripeWebhook(signed(event('cs_test_1')))).status).toBe(200);
    const orders = await ordersFor(userId);
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ checkoutSessionId: 'cs_test_1', totalCents: 79998 });
    expect((await getProduct('camera')).quantity).toBe(startStock - 2);
  });

  it('ignores unpaid sessions and unrelated events', async () => {
    vi.spyOn(stripe.checkout.sessions, 'retrieve').mockResolvedValue({
      id: 'cs_test_1',
      client_reference_id: userId,
      payment_status: 'unpaid',
    } as never);
    expect((await handleStripeWebhook(signed(event('cs_test_1')))).status).toBe(200);
    expect(
      (await handleStripeWebhook(signed({ ...event('cs_test_1'), type: 'customer.created' }))).status,
    ).toBe(200);
    expect(await ordersFor(userId)).toHaveLength(0);
  });
});
