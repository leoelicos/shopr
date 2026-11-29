import { announce } from '../store/announcer';
import { maxQuantity, useCart, type CartProduct } from '../store/cart';
import { plural } from './format';

type Addable = Omit<CartProduct, 'productId'> & { id: string };

/** Add to cart and say what happened, including when stock caps the quantity. */
export function useAddToCart() {
  const add = useCart((s) => s.add);
  return (product: Addable, quantity = 1) => {
    const { id, slug, name, image, imageAlt, priceCents, quantity: stock } = product;
    const next = add({ productId: id, slug, name, image, imageAlt, priceCents, quantity: stock }, quantity);
    if (next === 0) announce(`${product.name} is out of stock.`);
    else if (next === maxQuantity(product.quantity) && next < quantity)
      announce(`Only ${product.quantity} available. ${product.name}: ${plural(next, 'item')} in your cart.`);
    else announce(`Added ${product.name}. ${plural(next, 'item')} of this in your cart.`);
    return next;
  };
}
