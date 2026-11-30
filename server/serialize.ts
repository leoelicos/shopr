import type * as schema from './db/schema.js';
import type {
  Category as GqlCategory,
  Order as GqlOrder,
  Product as GqlProduct,
  User as GqlUser,
} from './generated/resolvers.js';

type CategoryRow = typeof schema.categories.$inferSelect;
export type ProductRow = typeof schema.products.$inferSelect;
export type ProductWithCategory = ProductRow & { category: CategoryRow };
type OrderRow = typeof schema.orders.$inferSelect;
type OrderItemRow = typeof schema.orderItems.$inferSelect;
export type OrderWithItems = OrderRow & { items: OrderItemRow[] };
type UserRow = typeof schema.users.$inferSelect;

/** GraphQL parent for User: orders are resolved lazily by the User.orders field resolver. */
export type UserParent = Omit<GqlUser, 'orders'>;

export const toCategory = (c: CategoryRow): GqlCategory => ({ id: c.id, name: c.name, slug: c.slug });

export const toProduct = (p: ProductWithCategory): GqlProduct => ({
  id: p.id,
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

export const toOrder = (o: OrderWithItems): GqlOrder => ({
  id: o.id,
  purchasedAt: o.purchasedAt.toISOString(),
  totalCents: o.totalCents,
  itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
  items: o.items.map((i) => ({
    productId: i.productId,
    slug: i.slug,
    name: i.name,
    image: i.image,
    imageAlt: i.imageAlt,
    priceCents: i.priceCents,
    quantity: i.quantity,
  })),
});

export const toUser = (u: Pick<UserRow, 'id' | 'firstName' | 'lastName' | 'email'>): UserParent => ({
  id: u.id,
  firstName: u.firstName,
  lastName: u.lastName,
  email: u.email,
});
