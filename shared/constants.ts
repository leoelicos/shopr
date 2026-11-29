/** Zero-dependency helpers shared by the browser and the API (keeps zod out of the main bundle). */

export const MAX_QTY_PER_LINE = 20;

/** Price formatting in one place. Prices are stored as integer cents. */
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatPrice = (cents: number): string => usd.format(cents / 100);

export const slugify = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-');
