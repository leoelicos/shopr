export { formatPrice } from '../../shared/constants';

const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'long' });
export const formatDate = (iso: string): string => dateFmt.format(new Date(iso));

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** Only allow same-site relative redirects (no `//evil.com`, no `javascript:`). */
export function safeNext(value: string | null, fallback = '/'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  return value;
}
