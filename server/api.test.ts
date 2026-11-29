import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from './db.js';
import { Product, User } from './models/index.js';
import { seedDatabase } from './seed-data.js';
import { CSRF_HEADER, createShoprYoga } from './yoga.js';

const yoga = createShoprYoga();

type Result<T = Record<string, unknown>> = {
  data?: T;
  errors?: Array<{ message: string; extensions?: { code?: string; fields?: Record<string, string> } }>;
};

async function call<T = Record<string, unknown>>(
  query: string,
  variables: Record<string, unknown> = {},
  { cookie, csrf = true }: { cookie?: string; csrf?: boolean } = {},
) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (csrf) headers[CSRF_HEADER] = '1';
  if (cookie) headers.cookie = cookie;
  const res = await yoga.fetch('http://localhost/graphql', {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, body: (await res.json()) as Result<T>, cookie: setCookie?.split(';')[0] };
}

const SIGNUP = /* GraphQL */ `
  mutation ($input: SignupInput!) {
    signup(input: $input) {
      id
      firstName
    }
  }
`;

async function signup(email = 'ada@example.com') {
  const r = await call(SIGNUP, {
    input: { firstName: 'Ada', lastName: 'Lovelace', email, password: 'correct horse battery' },
  });
  expect(r.body.errors).toBeUndefined();
  expect(r.cookie).toMatch(/^shopr_session=/);
  return r.cookie as string;
}

beforeAll(async () => {
  await connectDb();
});
beforeEach(async () => {
  await seedDatabase();
});
afterAll(async () => {
  await disconnectDb();
});

describe('catalog', () => {
  it('lists, filters, searches and sorts products', async () => {
    const all = await call<{ products: Array<{ name: string; priceCents: number }> }>(
      `{ products { name priceCents } }`,
    );
    expect(all.body.data?.products.length).toBe(12);

    const sorted = await call<{ products: Array<{ priceCents: number }> }>(
      `{ products(filter: { sort: PRICE_ASC }) { priceCents } }`,
    );
    const prices = sorted.body.data?.products.map((p) => p.priceCents) ?? [];
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));

    const search = await call<{ products: Array<{ name: string }> }>(
      `{ products(filter: { search: "coff" }) { name } }`,
    );
    expect(search.body.data?.products.map((p) => p.name)).toEqual(['Canned Coffee']);

    // Regex metacharacters are escaped, not executed.
    const weird = await call<{ products: unknown[] }>(`{ products(filter: { search: ".*" }) { name } }`);
    expect(weird.body.data?.products).toEqual([]);
  });

  it('returns null for an unknown product', async () => {
    const r = await call(`{ product(slug: "nope") { id } }`);
    expect(r.body.data).toEqual({ product: null });
  });
});

describe('auth', () => {
  it('signs up, reads me with the cookie, and logs out', async () => {
    const cookie = await signup();
    const me = await call(`{ me { email firstName } }`, {}, { cookie });
    expect(me.body.data).toEqual({ me: { email: 'ada@example.com', firstName: 'Ada' } });
    const out = await call(`mutation { logout }`, {}, { cookie });
    expect(out.cookie).toBe('shopr_session=');
  });

  it('never returns the password hash', async () => {
    await signup();
    const doc = await User.findOne({ email: 'ada@example.com' }).select('+password').lean();
    expect(doc?.password).toMatch(/^\$2[aby]\$12\$/);
  });

  it('rejects a duplicate email with a field error', async () => {
    await signup();
    const r = await call(SIGNUP, {
      input: { firstName: 'A', lastName: 'B', email: 'ADA@example.com', password: 'another long one' },
    });
    expect(r.body.errors?.[0]?.extensions?.fields).toHaveProperty('email');
  });

  it('validates input on the server too', async () => {
    const r = await call(SIGNUP, {
      input: { firstName: '', lastName: 'B', email: 'bad', password: 'short' },
    });
    expect(r.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(Object.keys(r.body.errors?.[0]?.extensions?.fields ?? {})).toEqual([
      'firstName',
      'email',
      'password',
    ]);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await signup();
    const q = `mutation ($e: String!, $p: String!) { login(email: $e, password: $p) { id } }`;
    const wrong = await call(q, { e: 'ada@example.com', p: 'not the password' });
    const unknown = await call(q, { e: 'nobody@example.com', p: 'not the password' });
    expect(wrong.body.errors?.[0]?.message).toBe(unknown.body.errors?.[0]?.message);
  });

  it('ignores a tampered session cookie', async () => {
    const r = await call(`{ me { id } }`, {}, { cookie: 'shopr_session=eyJhbGciOiJub25lIn0.e30.' });
    expect(r.body.data).toEqual({ me: null });
  });

  it('blocks mutations without the CSRF header', async () => {
    const r = await call(`mutation { logout }`, {}, { csrf: false });
    expect(r.status).toBe(403);
  });
});

describe('checkout (demo mode, no Stripe key)', () => {
  const CHECKOUT = /* GraphQL */ `
    mutation ($items: [CartItemInput!]!) {
      createCheckoutSession(items: $items) {
        url
        demo
      }
    }
  `;

  it('requires login', async () => {
    const p = await Product.findOne().lean();
    const r = await call(CHECKOUT, { items: [{ productId: p?._id.toString(), quantity: 1 }] });
    expect(r.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('prices from the database, records the order once and decrements stock', async () => {
    const cookie = await signup();
    const p = await Product.findOne({ slug: 'camera' }).lean();
    if (!p) throw new Error('seed missing camera');

    const r = await call<{ createCheckoutSession: { url: string; demo: boolean } }>(
      CHECKOUT,
      { items: [{ productId: p._id.toString(), quantity: 2 }] },
      { cookie },
    );
    expect(r.body.errors).toBeUndefined();
    const { url, demo } = r.body.data?.createCheckoutSession ?? { url: '', demo: false };
    expect(demo).toBe(true);
    const sessionId = new URL(url).searchParams.get('session_id') ?? '';

    const q = `query ($s: String!) { checkoutResult(sessionId: $s) { totalCents itemCount } }`;
    const first = await call(q, { s: sessionId }, { cookie });
    const again = await call(q, { s: sessionId }, { cookie });
    expect(first.body.data).toEqual({ checkoutResult: { totalCents: p.priceCents * 2, itemCount: 2 } });
    expect(again.body.data).toEqual(first.body.data);

    const after = await Product.findById(p._id).lean();
    expect(after?.quantity).toBe(p.quantity - 2);

    const orders = await call<{ me: { orders: unknown[] } }>(`{ me { orders { id } } }`, {}, { cookie });
    expect(orders.body.data?.me.orders).toHaveLength(1);
  });

  it('refuses to sell more than is in stock', async () => {
    const cookie = await signup();
    const p = await Product.findOneAndUpdate(
      { slug: 'camera' },
      { quantity: 1 },
      { returnDocument: 'after' },
    ).lean();
    const r = await call(CHECKOUT, { items: [{ productId: p?._id.toString(), quantity: 2 }] }, { cookie });
    expect(r.body.errors?.[0]?.extensions?.code).toBe('OUT_OF_STOCK');
  });

  it('does not let one shopper read another’s order', async () => {
    const a = await signup('a@example.com');
    const b = await signup('b@example.com');
    const p = await Product.findOne().lean();
    const r = await call<{ createCheckoutSession: { url: string } }>(
      CHECKOUT,
      { items: [{ productId: p?._id.toString(), quantity: 1 }] },
      { cookie: a },
    );
    const sessionId = new URL(r.body.data?.createCheckoutSession.url ?? '').searchParams.get('session_id');
    const peek = await call(
      `query ($s: String!) { checkoutResult(sessionId: $s) { id } }`,
      { s: sessionId },
      { cookie: b },
    );
    expect(peek.body.data).toEqual({ checkoutResult: null });
  });
});
