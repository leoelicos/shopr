import { and, asc, desc, eq, gt, ilike, sql, type SQL } from 'drizzle-orm';
import { loginSchema, signupSchema } from '../shared/validation.js';
import { clearSessionCookie, sessionCookie } from './auth.js';
import { checkoutResult, createCheckoutSession } from './checkout.js';
import * as schema from './db/schema.js';
import { badInput, parseOrThrow, unauthenticated } from './errors.js';
import type { ProductSort, Resolvers } from './generated/resolvers.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { toCategory, toOrder, toProduct, toUser } from './serialize.js';

const { categories, orders, products, users } = schema;

const SORTS: Record<ProductSort, SQL[]> = {
  FEATURED: [asc(products.rank)],
  PRICE_ASC: [asc(products.priceCents), asc(products.rank)],
  PRICE_DESC: [desc(products.priceCents), asc(products.rank)],
  NAME: [asc(products.name)],
};

/** LIKE wildcards in user input are matched literally. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** A real hash of a random string: comparing against it keeps login timing flat for unknown emails. */
const DUMMY_HASH = '$2b$12$nyyGBmEA.rKqcZCJ33e8WeQIQYcFxZkEQyJ1r.VBekvYvLAYyE.2C';

const EMAIL_TAKEN = () =>
  badInput('An account with that email already exists. Try logging in.', {
    email: 'An account with that email already exists.',
  });

export const resolvers: Resolvers = {
  Query: {
    categories: async (_, __, { db }) =>
      (await db.select().from(categories).orderBy(asc(categories.name))).map(toCategory),

    products: async (_, { filter }, { db }) => {
      const where: SQL[] = [];
      if (filter?.category) {
        const [cat] = await db
          .select({ id: categories.id })
          .from(categories)
          .where(eq(categories.slug, filter.category));
        if (!cat) return [];
        where.push(eq(products.categoryId, cat.id));
      }
      const search = filter?.search?.trim().slice(0, 80);
      if (search) where.push(ilike(products.name, `%${escapeLike(search)}%`));
      if (filter?.inStockOnly) where.push(gt(products.quantity, 0));

      const rows = await db.query.products.findMany({
        where: and(...where),
        orderBy: SORTS[filter?.sort ?? 'FEATURED'],
        with: { category: true },
      });
      return rows.map(toProduct);
    },

    product: async (_, { slug }, { db }) => {
      const row = await db.query.products.findFirst({
        where: eq(products.slug, slug.toLowerCase()),
        with: { category: true },
      });
      return row ? toProduct(row) : null;
    },

    me: async (_, __, { db, userId }) => {
      if (!userId) return null;
      const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
      return user ? toUser(user) : null;
    },

    checkoutResult: (_, { sessionId }, ctx) => checkoutResult(ctx, sessionId),
  },

  User: {
    orders: async (user, _, { db }) => {
      const rows = await db.query.orders.findMany({
        where: eq(orders.userId, user.id),
        orderBy: [desc(orders.purchasedAt)],
        with: { items: true },
      });
      return rows.map(toOrder);
    },
  },

  Mutation: {
    signup: async (_, { input }, ctx) => {
      const data = parseOrThrow(signupSchema, input);
      const [existing] = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${data.email}`);
      if (existing) throw EMAIL_TAKEN();

      const [user] = await ctx.db
        .insert(users)
        .values({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          passwordHash: await hashPassword(data.password),
        })
        // Two simultaneous signups with one email: the unique index decides.
        .onConflictDoNothing()
        .returning();
      if (!user) throw EMAIL_TAKEN();
      ctx.setCookie(await sessionCookie(ctx.request, user.id));
      return toUser(user);
    },

    login: async (_, args, ctx) => {
      const { email, password } = parseOrThrow(loginSchema, args);
      const [user] = await ctx.db
        .select()
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`);
      const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !ok) throw badInput('That email and password don’t match an account.');
      ctx.setCookie(await sessionCookie(ctx.request, user.id));
      return toUser(user);
    },

    logout: (_, __, ctx) => {
      ctx.setCookie(clearSessionCookie(ctx.request));
      return true;
    },

    createCheckoutSession: (_, { items }, ctx) => {
      if (!ctx.userId) throw unauthenticated();
      return createCheckoutSession(ctx, items);
    },
  },
};
