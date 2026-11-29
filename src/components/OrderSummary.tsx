import { Link } from 'react-router';
import { formatPrice } from '../lib/format';
import { ProductImage } from './ProductImage';
import './OrderSummary.css';

type Item = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  priceCents: number;
  quantity: number;
};

/** Line items + total as a description list; used by checkout, success and order history. */
export function OrderLines({ items, label }: { items: Item[]; label: string }) {
  return (
    <ul className="order-lines" aria-label={label}>
      {items.map((i) => (
        <li key={i.productId} className="order-line">
          <ProductImage image={i.image} alt="" sizes="64px" className="order-line-img" />
          <div className="order-line-body">
            <Link to={`/products/${i.slug}`}>{i.name}</Link>
            <span className="mono order-line-meta">
              {i.quantity} × {formatPrice(i.priceCents)}
            </span>
          </div>
          <span className="mono order-line-total">{formatPrice(i.priceCents * i.quantity)}</span>
        </li>
      ))}
    </ul>
  );
}
