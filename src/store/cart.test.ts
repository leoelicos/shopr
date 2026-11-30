import { beforeEach, describe, expect, it } from 'vitest';
import { selectCount, selectSubtotal, useCart } from './cart';

const product = (over: Partial<{ productId: string; quantity: number; priceCents: number }> = {}) => ({
  productId: 'p1',
  slug: 'camera',
  name: 'Camera',
  image: 'camera',
  imageAlt: 'A camera',
  priceCents: 2500,
  quantity: 5,
  ...over,
});

describe('cart store', () => {
  beforeEach(() => useCart.setState({ lines: [], isOpen: false }));

  it('adds, merges and totals lines', () => {
    useCart.getState().add(product());
    useCart.getState().add(product(), 2);
    useCart.getState().add(product({ productId: 'p2', priceCents: 100 }));
    const s = useCart.getState();
    expect(s.lines).toHaveLength(2);
    expect(selectCount(s)).toBe(4);
    expect(selectSubtotal(s)).toBe(3 * 2500 + 100);
  });

  it('never exceeds stock', () => {
    expect(useCart.getState().add(product({ quantity: 2 }), 5)).toBe(2);
    useCart.getState().setQuantity('p1', 99);
    expect(useCart.getState().lines[0]?.quantity).toBe(2);
  });

  it('ignores sold-out products', () => {
    expect(useCart.getState().add(product({ quantity: 0 }))).toBe(0);
    expect(useCart.getState().lines).toHaveLength(0);
  });

  it('removes a line when quantity hits zero', () => {
    useCart.getState().add(product());
    useCart.getState().setQuantity('p1', 0);
    expect(useCart.getState().lines).toHaveLength(0);
  });

  it('persists lines (not UI state) to localStorage', () => {
    useCart.getState().add(product());
    useCart.getState().open();
    const saved = JSON.parse(localStorage.getItem('shopr-cart') ?? '{}') as {
      state: Record<string, unknown>;
    };
    expect(saved.state).toHaveProperty('lines');
    expect(saved.state).not.toHaveProperty('isOpen');
  });
});

describe('cart migration', () => {
  it('drops carts saved before product ids became UUIDs', async () => {
    localStorage.setItem(
      'shopr-cart',
      JSON.stringify({ state: { lines: [{ productId: 'a'.repeat(24), quantity: 1 }] }, version: 2 }),
    );
    await useCart.persist.rehydrate();
    expect(useCart.getState().lines).toEqual([]);
  });
});
