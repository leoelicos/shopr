import { loginSchema, signupSchema } from '../shared/validation.js';
import { clearSessionCookie, sessionCookie } from './auth.js';
import { checkoutResult, createCheckoutSession } from './checkout.js';
import { badInput, parseOrThrow, unauthenticated } from './errors.js';
import type { ProductSort, Resolvers } from './generated/resolvers.js';
import { Category, Product, User, verifyPassword } from './models/index.js';
import {
  toCategory,
  toProduct,
  toUser,
  type LeanCategory,
  type LeanProduct,
  type LeanUser,
} from './serialize.js';

const SORTS: Record<ProductSort, Record<string, 1 | -1>> = {
  FEATURED: { rank: 1 },
  PRICE_ASC: { priceCents: 1, rank: 1 },
  PRICE_DESC: { priceCents: -1, rank: 1 },
  NAME: { name: 1 },
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A real hash of a random string: comparing against it keeps login timing flat for unknown emails. */
const DUMMY_HASH = '$2b$12$nyyGBmEA.rKqcZCJ33e8WeQIQYcFxZkEQyJ1r.VBekvYvLAYyE.2C';

export const resolvers: Resolvers = {
  Query: {
    categories: async () => (await Category.find().sort({ name: 1 }).lean<LeanCategory[]>()).map(toCategory),

    products: async (_, { filter }) => {
      const query: Record<string, unknown> = {};
      if (filter?.category) {
        const cat = await Category.findOne({ slug: filter.category }).lean();
        if (!cat) return [];
        query.category = cat._id;
      }
      const search = filter?.search?.trim().slice(0, 80);
      if (search) query.name = { $regex: escapeRegex(search), $options: 'i' };
      if (filter?.inStockOnly) query.quantity = { $gt: 0 };
      const docs = await Product.find(query)
        // oxlint-disable-next-line unicorn/no-array-sort -- Mongoose query sort, not Array#sort
        .sort(SORTS[filter?.sort ?? 'FEATURED'])
        .populate('category')
        .lean<LeanProduct[]>();
      return docs.map(toProduct);
    },

    product: async (_, { slug }) => {
      const doc = await Product.findOne({ slug: slug.toLowerCase() })
        .populate('category')
        .lean<LeanProduct>();
      return doc ? toProduct(doc) : null;
    },

    me: async (_, __, ctx) => {
      if (!ctx.userId) return null;
      const user = await User.findById(ctx.userId).lean<LeanUser>();
      return user ? toUser(user) : null;
    },

    checkoutResult: (_, { sessionId }, ctx) => checkoutResult(ctx, sessionId),
  },

  Mutation: {
    signup: async (_, { input }, ctx) => {
      const data = parseOrThrow(signupSchema, input);
      if (await User.exists({ email: data.email })) {
        throw badInput('An account with that email already exists. Try logging in.', {
          email: 'An account with that email already exists.',
        });
      }
      const user = await User.create(data);
      ctx.setCookie(await sessionCookie(ctx.request, user.id));
      return toUser(user.toObject());
    },

    login: async (_, args, ctx) => {
      const { email, password } = parseOrThrow(loginSchema, args);
      const user = await User.findOne({ email }).select('+password');
      const ok = await verifyPassword(password, user?.password ?? DUMMY_HASH);
      if (!user || !ok) throw badInput('That email and password don’t match an account.');
      ctx.setCookie(await sessionCookie(ctx.request, user.id));
      return toUser(user.toObject());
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
