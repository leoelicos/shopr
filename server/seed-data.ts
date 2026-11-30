import { slugify } from '../shared/validation.js';
import { sql } from 'drizzle-orm';
import type { Db } from './db.js';
import * as schema from './db/schema.js';
import { hashPassword } from './passwords.js';

export const categories = ['Food', 'Household', 'Electronics', 'Books', 'Toys'] as const;
type CategoryName = (typeof categories)[number];

type SeedProduct = {
  name: string;
  category: CategoryName;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  priceCents: number;
  quantity: number;
};

export const products: SeedProduct[] = [
  {
    name: 'Tin of Cookies',
    category: 'Food',
    tagline: 'Butter cookies, five shapes, one very good tin.',
    description:
      'A round tin of Danish-style butter cookies: pretzels, rings, swirls and sugar-dusted squares nestled in paper cups. The tin outlives the cookies and becomes the sewing kit.',
    image: 'cookie-tin',
    imageAlt: 'An open round tin of assorted butter cookies on a lace tablecloth',
    priceCents: 299,
    quantity: 500,
  },
  {
    name: 'Canned Coffee',
    category: 'Food',
    tagline: 'Cold brew black, ready when you are.',
    description:
      'Smooth, unsweetened cold brew in a slim can. Crack it on the commute, pour it over ice, or keep one in the desk drawer for the 3 pm slump.',
    image: 'canned-coffee',
    imageAlt: 'A black can of coffee beside a paper cup on a red woven rug',
    priceCents: 199,
    quantity: 500,
  },
  {
    name: 'Toilet Paper',
    category: 'Household',
    tagline: 'Soft, strong, 3-ply. Never panic-buy again.',
    description:
      'Six rolls of quilted 3-ply tissue made from recycled fibre. Plastic-free paper wrap, septic safe, and absolutely not the scratchy kind.',
    image: 'toilet-paper',
    imageAlt: 'Rolls of white toilet paper stacked in a woven basket, one roll in front',
    priceCents: 799,
    quantity: 20,
  },
  {
    name: 'Handmade Soap',
    category: 'Household',
    tagline: 'Cold-process bars with shea and oat.',
    description:
      'Two unscented cold-process bars cured for six weeks. Shea butter and colloidal oat keep hands soft; no palm oil, no synthetic fragrance.',
    image: 'soap',
    imageAlt: 'Two cream-coloured bars of handmade soap resting on a natural fibre net',
    priceCents: 399,
    quantity: 50,
  },
  {
    name: 'Set of Wooden Spoons',
    category: 'Household',
    tagline: 'Olive-wood spoons for every spice and stir.',
    description:
      'A set of hand-carved wooden spoons and a multi-well spice spoon. Oiled, food safe and kind to non-stick pans. Wash by hand, oil now and then.',
    image: 'wooden-spoons',
    imageAlt: 'A wooden spoon with four wells holding salt, peppercorns, cloves and cardamom',
    priceCents: 1499,
    quantity: 100,
  },
  {
    name: 'Camera',
    category: 'Electronics',
    tagline: 'A 24 MP DSLR with an 18–55 mm kit lens.',
    description:
      'An entry-level DSLR that grows with you: 24-megapixel sensor, optical viewfinder, 5 fps burst and a sharp 18–55 mm zoom. Strap and battery included.',
    image: 'camera',
    imageAlt: 'A black digital SLR camera with a zoom lens and yellow-trimmed neck strap',
    priceCents: 39999,
    quantity: 30,
  },
  {
    name: 'Tablet',
    category: 'Electronics',
    tagline: 'A 10-inch screen for reading, sketching and streaming.',
    description:
      'A bright 10-inch tablet with all-day battery, 128 GB of storage and stylus support. Light enough to hold one-handed on the couch.',
    image: 'tablet',
    imageAlt: 'Two hands holding a tablet that shows a grid of photos',
    priceCents: 19999,
    quantity: 30,
  },
  {
    name: 'Tales at Bedtime',
    category: 'Books',
    tagline: 'Twenty-four short stories for small hours.',
    description:
      'A clothbound collection of classic fairy tales and fables, each one short enough to finish before eyelids win. Ribbon bookmark included.',
    image: 'bedtime-book',
    imageAlt: 'An old hardback book lying open, its yellowed pages full of text',
    priceCents: 999,
    quantity: 100,
  },
  {
    name: 'Spinning Top',
    category: 'Toys',
    tagline: 'Tin-plate top with a pump handle and a hum.',
    description:
      'A retro tin-plate spinning top painted in bright bands. Pump the handle and it whirls and hums for a surprisingly long time. Ages 3 and up.',
    image: 'spinning-top',
    imageAlt: 'A colourful striped tin spinning top with a red handle on a purple wooden floor',
    priceCents: 199,
    quantity: 1000,
  },
  {
    name: 'Set of Plastic Horses',
    category: 'Toys',
    tagline: 'Four hand-painted ponies, ready to roam.',
    description:
      'Four sturdy, hand-painted toy horses in chestnut, bay and black. Perfect for farm sets, desk décor or a very small rodeo.',
    image: 'plastic-horses',
    imageAlt: 'Four small toy horses standing on a green surface',
    priceCents: 299,
    quantity: 1000,
  },
  {
    name: 'Teddy Bear',
    category: 'Toys',
    tagline: 'Plush, huggable, unreasonably good listener.',
    description:
      'A soft plush teddy with jointed arms and a stitched smile. Surface washable and made to survive years of adventures.',
    image: 'teddy-bear',
    imageAlt: 'A cream teddy bear sitting on a wooden bench surrounded by green leaves',
    priceCents: 799,
    quantity: 100,
  },
  {
    name: 'Alphabet Blocks',
    category: 'Toys',
    tagline: 'Twenty-six wooden blocks that spell PLAY.',
    description:
      'Solid beech blocks with embossed letters and numbers in non-toxic paint. Stack them, spell with them, knock them over. Repeat.',
    image: 'alphabet-blocks',
    imageAlt: 'Wooden alphabet blocks spelling PLAY in front of a blurred stack of blocks',
    priceCents: 999,
    quantity: 600,
  },
];

export const demoUsers = [
  { firstName: 'Pamela', lastName: 'Washington', email: 'pamela@testmail.com', password: 'password12345' },
  { firstName: 'Elijah', lastName: 'Holt', email: 'eholt@testmail.com', password: 'password12345' },
];

/** Wipes and reseeds categories, products, demo users and one demo order. */
export async function seedDatabase(db: Db): Promise<void> {
  const { categories: cats, orderItems, orders, products: prods, users } = schema;
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`truncate table ${orderItems}, ${orders}, ${users}, ${prods}, ${cats} restart identity cascade`,
    );

    const catRows = await tx
      .insert(cats)
      .values(categories.map((name) => ({ name, slug: slugify(name) })))
      .returning();
    const catId = new Map(catRows.map((c) => [c.name, c.id]));

    const productRows = await tx
      .insert(prods)
      .values(
        products.map(({ category, ...p }, rank) => {
          const categoryId = catId.get(category);
          if (!categoryId) throw new Error(`Unknown category ${category}`);
          return { ...p, slug: slugify(p.name), rank, categoryId };
        }),
      )
      .returning();

    const userRows = await tx
      .insert(users)
      .values(
        await Promise.all(
          demoUsers.map(async ({ password, ...u }) => ({ ...u, passwordHash: await hashPassword(password) })),
        ),
      )
      .returning({ id: users.id });

    const [cookies, coffee] = productRows;
    const pamela = userRows[0];
    if (cookies && coffee && pamela) {
      const [order] = await tx
        .insert(orders)
        .values({
          userId: pamela.id,
          purchasedAt: new Date('2026-11-01T09:30:00Z'),
          totalCents: cookies.priceCents * 2 + coffee.priceCents,
          checkoutSessionId: 'seed_order_1',
        })
        .returning({ id: orders.id });
      if (order) {
        await tx.insert(orderItems).values(
          [cookies, coffee].map((p, j) => ({
            orderId: order.id,
            productId: p.id,
            slug: p.slug,
            name: p.name,
            image: p.image,
            imageAlt: p.imageAlt,
            priceCents: p.priceCents,
            quantity: j === 0 ? 2 : 1,
          })),
        );
      }
    }
  });
}
