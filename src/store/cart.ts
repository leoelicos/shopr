import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { MAX_QTY_PER_LINE } from '../../shared/constants';

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  imageAlt: string;
  priceCents: number;
  quantity: number;
  /** Stock when added; caps the stepper so we never promise what we don't have. */
  stock: number;
};

export type CartProduct = Omit<CartLine, 'quantity' | 'stock'> & { quantity: number };

type CartState = {
  lines: CartLine[];
  isOpen: boolean;
  add: (product: CartProduct, quantity?: number) => number;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
};

const maxFor = (stock: number) => Math.max(0, Math.min(stock, MAX_QTY_PER_LINE));

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      isOpen: false,

      /** Adds up to the stock limit; returns the line's new quantity. */
      add: ({ quantity: stock, ...product }, quantity = 1) => {
        const existing = get().lines.find((l) => l.productId === product.productId);
        const max = maxFor(stock);
        const next = Math.min((existing?.quantity ?? 0) + quantity, max);
        if (next <= 0) return 0;
        set((s) => ({
          lines: existing
            ? s.lines.map((l) => (l.productId === product.productId ? { ...l, quantity: next, stock } : l))
            : [...s.lines, { ...product, quantity: next, stock }],
        }));
        return next;
      },

      setQuantity: (productId, quantity) =>
        set((s) => ({
          lines: s.lines.flatMap((l) => {
            if (l.productId !== productId) return [l];
            const q = Math.min(Math.max(0, Math.round(quantity)), maxFor(l.stock));
            return q > 0 ? [{ ...l, quantity: q }] : [];
          }),
        })),

      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    {
      name: 'shopr-cart',
      // v3: product ids became UUIDs (Postgres). Older carts can't be priced, so start fresh.
      version: 3,
      migrate: () => ({ lines: [] }),
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);

export const selectCount = (s: CartState) => s.lines.reduce((n, l) => n + l.quantity, 0);
export const selectSubtotal = (s: CartState) => s.lines.reduce((n, l) => n + l.priceCents * l.quantity, 0);
export const maxQuantity = maxFor;

/** Keep carts in sync across tabs. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'shopr-cart') void useCart.persist.rehydrate();
  });
}
