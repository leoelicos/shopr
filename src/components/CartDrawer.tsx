import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { formatPrice } from '../../shared/constants';
import { announce } from '../store/announcer';
import { maxQuantity, selectCount, selectSubtotal, useCart } from '../store/cart';
import { Icon } from './Icon';
import { ProductImage } from './ProductImage';
import { QuantityStepper } from './QuantityStepper';
import './CartDrawer.css';

/**
 * Cart drawer on a native modal <dialog>: the browser handles the focus trap,
 * inert background, Escape to close and focus return to the opener.
 */
export function CartDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const { lines, isOpen, close, setQuantity, remove } = useCart();
  const count = useCart(selectCount);
  const subtotal = useCart(selectSubtotal);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const changeQty = (id: string, name: string, q: number) => {
    setQuantity(id, q);
    announce(q > 0 ? `${name}: quantity ${q}.` : `${name} removed from cart.`);
  };

  return (
    // Keyboard users close with Escape (native) or the Close button; the click
    // handler only adds pointer light-dismiss on the backdrop.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className="cart-drawer"
      aria-labelledby="cart-title"
      onClose={close}
      onClick={(e) => {
        // Light dismiss: a click on the backdrop lands on the <dialog> itself.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="cart-inner">
        <header className="cart-head">
          <h2 id="cart-title">
            Your cart <span className="cart-head-count mono">({count})</span>
          </h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close cart">
            <Icon name="close" />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="cart-empty">
            <Icon name="bag" size={48} />
            <p>Your cart is empty. Small things are waiting.</p>
            <Link to="/#catalog" className="btn btn-primary" onClick={close}>
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="cart-lines" aria-label="Items in your cart">
              {lines.map((l) => (
                <li key={l.productId} className="cart-line">
                  <ProductImage image={l.image} alt="" sizes="96px" className="cart-line-img" />
                  <div className="cart-line-body">
                    <Link to={`/products/${l.slug}`} className="cart-line-name" onClick={close}>
                      {l.name}
                    </Link>
                    <span className="mono cart-line-price">{formatPrice(l.priceCents)} each</span>
                    <div className="cart-line-actions">
                      <QuantityStepper
                        value={l.quantity}
                        max={maxQuantity(l.stock)}
                        label={l.name}
                        onChange={(q) => changeQty(l.productId, l.name, q)}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost cart-remove"
                        onClick={() => {
                          remove(l.productId);
                          announce(`${l.name} removed from cart.`);
                        }}
                      >
                        <Icon name="trash" size={18} />
                        Remove<span className="sr-only"> {l.name}</span>
                      </button>
                    </div>
                  </div>
                  <span className="mono cart-line-total">{formatPrice(l.priceCents * l.quantity)}</span>
                </li>
              ))}
            </ul>
            <footer className="cart-foot">
              <dl className="cart-sum">
                <div>
                  <dt>Subtotal</dt>
                  <dd className="mono">{formatPrice(subtotal)}</dd>
                </div>
                <div>
                  <dt>Shipping</dt>
                  <dd className="mono">Free</dd>
                </div>
              </dl>
              <Link
                to="/checkout"
                className="btn btn-primary btn-lg btn-block"
                onClick={close}
                viewTransition
              >
                Checkout · {formatPrice(subtotal)}
                <Icon name="arrow" />
              </Link>
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
