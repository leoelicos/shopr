/** Small query helpers for the API tests (PGlite-backed, see db.ts). */
import { asc, eq, sql } from 'drizzle-orm';
import { connectDb } from './db.js';
import * as schema from './db/schema.js';

const { orders, products, users } = schema;

export async function getProduct(slug?: string) {
  const db = await connectDb();
  const [p] = await db
    .select()
    .from(products)
    .where(slug ? eq(products.slug, slug) : undefined)
    .orderBy(asc(products.rank))
    .limit(1);
  if (!p) throw new Error(`No product ${slug ?? ''}`);
  return p;
}

export async function setStock(slug: string, quantity: number) {
  const db = await connectDb();
  const [p] = await db.update(products).set({ quantity }).where(eq(products.slug, slug)).returning();
  if (!p) throw new Error(`No product ${slug}`);
  return p;
}

export async function ordersFor(userId: string) {
  const db = await connectDb();
  return db.query.orders.findMany({ where: eq(orders.userId, userId), with: { items: true } });
}

export async function passwordHashFor(email: string) {
  const db = await connectDb();
  const [u] = await db
    .select({ hash: users.passwordHash })
    .from(users)
    .where(sql`lower(${users.email}) = ${email}`);
  return u?.hash;
}

export async function createUser(email: string) {
  const db = await connectDb();
  const [u] = await db
    .insert(users)
    .values({ firstName: 'W', lastName: 'H', email, passwordHash: 'x' })
    .returning({ id: users.id });
  if (!u) throw new Error('insert failed');
  return u.id;
}
