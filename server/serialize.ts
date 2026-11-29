import type {
  Category as GqlCategory,
  Order as GqlOrder,
  Product as GqlProduct,
  User as GqlUser,
} from './generated/resolvers.js';

type Id = { toString(): string };

export type LeanCategory = { _id: Id; name: string; slug: string };
export type LeanProduct = {
  _id: Id;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  priceCents: number;
  quantity: number;
  category: LeanCategory;
};
export type LeanOrder = {
  _id: Id;
  purchaseDate: Date;
  totalCents: number;
  checkoutSessionId?: string | null;
  items: Array<{
    product: Id;
    slug: string;
    name: string;
    image: string;
    imageAlt: string;
    priceCents: number;
    quantity: number;
  }>;
};
export type LeanUser = { _id: Id; firstName: string; lastName: string; email: string; orders?: LeanOrder[] };

export const toCategory = (c: LeanCategory): GqlCategory => ({
  id: c._id.toString(),
  name: c.name,
  slug: c.slug,
});

export const toProduct = (p: LeanProduct): GqlProduct => ({
  id: p._id.toString(),
  name: p.name,
  slug: p.slug,
  tagline: p.tagline,
  description: p.description,
  image: p.image,
  imageAlt: p.imageAlt,
  priceCents: p.priceCents,
  quantity: p.quantity,
  inStock: p.quantity > 0,
  category: toCategory(p.category),
});

export const toOrder = (o: LeanOrder): GqlOrder => ({
  id: o._id.toString(),
  purchasedAt: new Date(o.purchaseDate).toISOString(),
  totalCents: o.totalCents,
  itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
  items: o.items.map((i) => ({
    productId: i.product.toString(),
    slug: i.slug,
    name: i.name,
    image: i.image,
    imageAlt: i.imageAlt,
    priceCents: i.priceCents,
    quantity: i.quantity,
  })),
});

export const toUser = (u: LeanUser): GqlUser => ({
  id: u._id.toString(),
  firstName: u.firstName,
  lastName: u.lastName,
  email: u.email,
  orders: (u.orders ?? [])
    .toSorted((a, b) => +new Date(b.purchaseDate) - +new Date(a.purchaseDate))
    .map(toOrder),
});
