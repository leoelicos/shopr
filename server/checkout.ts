import { randomUUID } from 'node:crypto';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { GraphQLError } from 'graphql';
import { cartItemsSchema, MAX_QTY_PER_LINE } from '../shared/validation.js';
import type { Context } from './context.js';
import type { Db } from './db.js';
import * as schema from './db/schema.js';
import { parseOrThrow, unauthenticated } from './errors.js';
import { toOrder, type ProductRow } from './serialize.js';
import { getStripe } from './stripe.js';

const { orderItems, orders, products, users } = schema;

type Line = { product: ProductRow; quantity: number };

/** Validate the cart against the database: prices and stock come from the server, never the client. */
async function priceCart(db: Db, raw: unknown): Promise<Line[]> {
  const items = parseOrThrow(cartItemsSchema, raw);
  const merged = new Map<string, number>();
  for (const i of items)
    merged.set(i.productId, Math.min((merged.get(i.productId) ?? 0) + i.quantity, MAX_QTY_PER_LINE));

  const found = await db
    .select()
    .from(products)
    .where(inArray(products.id, [...merged.keys()]));
  const byId = new Map(found.map((p) => [p.id, p]));

  return [...merged].map(([id, quantity]) => {
    const product = byId.get(id);
    if (!product) {
      throw new GraphQLError('One of the items in your cart is no longer available.', {
        extensions: { code: 'NOT_FOUND', productId: id },
      });
    }
    if (product.quantity < quantity) {
      throw new GraphQLError(`Only ${product.quantity} × ${product.name} left in stock.`, {
        extensions: { code: 'OUT_OF_STOCK', productId: id, available: product.quantity },
      });
    }
    return { product, quantity };
  });
}

/**
 * Record an order exactly once per checkout session, in one transaction:
 * the unique checkout_session_id makes retries (webhook + success page) no-ops,
 * and stock is only decremented when the order row is actually inserted.
 */
async function recordOrder(db: Db, userId: string, lines: Line[], sessionId: string): Promise<void> {
  if (lines.length === 0) return;
  await db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        userId,
        checkoutSessionId: sessionId,
        totalCents: lines.reduce((sum, l) => sum + l.product.priceCents * l.quantity, 0),
      })
      .onConflictDoNothing({ target: orders.checkoutSessionId })
      .returning({ id: orders.id });
    if (!order) return; // already recorded

    await tx.insert(orderItems).values(
      lines.map(({ product, quantity }) => ({
        orderId: order.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        imageAlt: product.imageAlt,
        priceCents: product.priceCents,
        quantity,
      })),
    );
    for (const l of lines) {
      await tx
        .update(products)
        .set({ quantity: sql`greatest(0, ${products.quantity} - ${l.quantity})` })
        .where(eq(products.id, l.product.id));
    }
  });
}

async function findOrder(db: Db, userId: string, sessionId: string) {
  const order = await db.query.orders.findFirst({
    where: and(eq(orders.userId, userId), eq(orders.checkoutSessionId, sessionId)),
    with: { items: true },
  });
  return order ? toOrder(order) : null;
}

export async function createCheckoutSession(ctx: Context, rawItems: unknown) {
  if (!ctx.userId) throw unauthenticated();
  const lines = await priceCart(ctx.db, rawItems);
  const stripe = getStripe();

  if (!stripe) {
    // Demo mode: no keys configured, so record the order without taking payment.
    const sessionId = `demo_${randomUUID()}`;
    await recordOrder(ctx.db, ctx.userId, lines, sessionId);
    return { url: `${ctx.origin}/success?session_id=${sessionId}`, demo: true };
  }

  const [user] = await ctx.db.select({ email: users.email }).from(users).where(eq(users.id, ctx.userId));
  if (!user) throw unauthenticated();
  const publicImages = ctx.origin.startsWith('https://');

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    client_reference_id: ctx.userId,
    line_items: lines.map(({ product, quantity }) => ({
      quantity,
      price_data: {
        currency: 'usd',
        unit_amount: product.priceCents,
        product_data: {
          name: product.name,
          description: product.tagline,
          ...(publicImages ? { images: [`${ctx.origin}/images/${product.image}-640.jpg`] } : {}),
          metadata: { productId: product.id },
        },
      },
    })),
    success_url: `${ctx.origin}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${ctx.origin}/checkout?cancelled=1`,
  });
  if (!session.url) throw new GraphQLError('Stripe did not return a checkout URL.');
  return { url: session.url, demo: false };
}

/**
 * Record the order for a paid Stripe Checkout Session. Safe to call any number of
 * times (success page, webhook retries): recordOrder is idempotent per session.
 */
export async function fulfilCheckoutSession(
  db: Db,
  sessionId: string,
  expectedUserId?: string,
): Promise<string | null> {
  const stripe = getStripe();
  if (!stripe) return null;

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const userId = session.client_reference_id;
  if (!userId || session.payment_status !== 'paid') return null;
  if (expectedUserId && userId !== expectedUserId) return null;

  const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, {
    limit: 100,
    expand: ['data.price.product'],
  });
  const ids = lineItems.data.map((li) => {
    const product = li.price?.product;
    return typeof product === 'object' && product && 'metadata' in product
      ? product.metadata.productId
      : undefined;
  });
  const wanted = ids.filter((x): x is string => Boolean(x));
  const found = wanted.length ? await db.select().from(products).where(inArray(products.id, wanted)) : [];
  const byId = new Map(found.map((p) => [p.id, p]));
  const lines: Line[] = lineItems.data.flatMap((li, i) => {
    const product = byId.get(ids[i] ?? '');
    return product
      ? [
          {
            product: { ...product, priceCents: li.price?.unit_amount ?? product.priceCents },
            quantity: li.quantity ?? 1,
          },
        ]
      : [];
  });

  await recordOrder(db, userId, lines, sessionId);
  return userId;
}

export async function checkoutResult(ctx: Context, sessionId: string) {
  if (!ctx.userId) throw unauthenticated();
  const existing = await findOrder(ctx.db, ctx.userId, sessionId);
  if (existing || sessionId.startsWith('demo_')) return existing;

  const userId = await fulfilCheckoutSession(ctx.db, sessionId, ctx.userId);
  return userId ? findOrder(ctx.db, ctx.userId, sessionId) : null;
}
