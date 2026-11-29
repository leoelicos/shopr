import { randomUUID } from 'node:crypto';
import { GraphQLError } from 'graphql';
import { Types } from 'mongoose';
import { cartItemsSchema, MAX_QTY_PER_LINE } from '../shared/validation.js';
import type { Context } from './context.js';
import { parseOrThrow, unauthenticated } from './errors.js';
import { Product, User } from './models/index.js';
import { toOrder, type LeanOrder, type LeanProduct } from './serialize.js';
import { getStripe } from './stripe.js';

type Line = { product: LeanProduct; quantity: number };

/** Validate the cart against the database: prices and stock come from the server, never the client. */
async function priceCart(raw: unknown): Promise<Line[]> {
  const items = parseOrThrow(cartItemsSchema, raw);
  const merged = new Map<string, number>();
  for (const i of items)
    merged.set(i.productId, Math.min((merged.get(i.productId) ?? 0) + i.quantity, MAX_QTY_PER_LINE));

  const found = await Product.find({ _id: { $in: [...merged.keys()] } })
    .populate('category')
    .lean<LeanProduct[]>();
  const byId = new Map(found.map((p) => [p._id.toString(), p]));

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

function orderFrom(lines: Line[], checkoutSessionId: string) {
  return {
    _id: new Types.ObjectId(),
    purchaseDate: new Date(),
    checkoutSessionId,
    totalCents: lines.reduce((sum, l) => sum + l.product.priceCents * l.quantity, 0),
    items: lines.map(({ product, quantity }) => ({
      product: product._id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      imageAlt: product.imageAlt,
      priceCents: product.priceCents,
      quantity,
    })),
  };
}

/**
 * Record an order exactly once per checkout session (atomic, idempotent),
 * then decrement stock for what was bought.
 */
async function recordOrder(userId: string, lines: Line[], sessionId: string): Promise<void> {
  const order = orderFrom(lines, sessionId);
  const res = await User.updateOne(
    { _id: userId, 'orders.checkoutSessionId': { $ne: sessionId } },
    { $push: { orders: order } },
  );
  if (res.modifiedCount === 1) {
    await Product.bulkWrite(
      lines.map((l) => ({
        updateOne: {
          filter: { _id: l.product._id },
          update: [{ $set: { quantity: { $max: [0, { $subtract: ['$quantity', l.quantity] }] } } }],
        },
      })),
    );
  }
}

async function findOrder(userId: string, sessionId: string) {
  const user = await User.findOne(
    { _id: userId, 'orders.checkoutSessionId': sessionId },
    { orders: { $elemMatch: { checkoutSessionId: sessionId } } },
  ).lean<{ orders: LeanOrder[] }>();
  const order = user?.orders[0];
  return order ? toOrder(order) : null;
}

export async function createCheckoutSession(ctx: Context, rawItems: unknown) {
  if (!ctx.userId) throw unauthenticated();
  const lines = await priceCart(rawItems);
  const stripe = getStripe();

  if (!stripe) {
    // Demo mode: no keys configured, so record the order without taking payment.
    const sessionId = `demo_${randomUUID()}`;
    await recordOrder(ctx.userId, lines, sessionId);
    return { url: `${ctx.origin}/success?session_id=${sessionId}`, demo: true };
  }

  const user = await User.findById(ctx.userId).lean();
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
          metadata: { productId: product._id.toString() },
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
  const found = await Product.find({ _id: { $in: ids.filter(Boolean) } })
    .populate('category')
    .lean<LeanProduct[]>();
  const byId = new Map(found.map((p) => [p._id.toString(), p]));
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

  await recordOrder(userId, lines, sessionId);
  return userId;
}

export async function checkoutResult(ctx: Context, sessionId: string) {
  if (!ctx.userId) throw unauthenticated();
  const existing = await findOrder(ctx.userId, sessionId);
  if (existing || sessionId.startsWith('demo_')) return existing;

  const userId = await fulfilCheckoutSession(sessionId, ctx.userId);
  return userId ? findOrder(ctx.userId, sessionId) : null;
}
