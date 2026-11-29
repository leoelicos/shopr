import { Link } from 'react-router';
import type { ProductsQuery } from '../gql/graphql';
import { formatPrice } from '../lib/format';
import { useAddToCart } from '../lib/useAddToCart';
import { vtName } from '../lib/viewTransition';
import { maxQuantity, useCart } from '../store/cart';
import { Icon } from './Icon';
import { ProductImage } from './ProductImage';
import './ProductCard.css';

type Product = ProductsQuery['products'][number];

export function ProductCard({ product, index }: { product: Product; index: number }) {
  const addToCart = useAddToCart();
  const inCart = useCart((s) => s.lines.find((l) => l.productId === product.id)?.quantity ?? 0);
  const atLimit = inCart >= maxQuantity(product.quantity);
  const low = product.inStock && product.quantity <= 5;

  return (
    <article className="card rise" style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
      <ProductImage
        image={product.image}
        alt={product.imageAlt}
        sizes="(min-width: 1100px) 320px, (min-width: 640px) 45vw, 92vw"
        priority={index < 3}
        className="card-img"
        transitionName={vtName(product.slug)}
      />
      <div className="card-body">
        <p className="card-cat eyebrow">{product.category.name}</p>
        <h3 className="card-title">
          <Link to={`/products/${product.slug}`} className="card-link" viewTransition>
            {product.name}
          </Link>
        </h3>
        <p className="card-tagline">{product.tagline}</p>
        <div className="card-foot">
          <p className="card-price mono">
            <span className="sr-only">Price: </span>
            {formatPrice(product.priceCents)}
          </p>
          {product.inStock ? (
            <button
              type="button"
              className="btn btn-primary card-add"
              disabled={atLimit}
              onClick={() => addToCart(product)}
            >
              <Icon name={inCart ? 'check' : 'plus'} size={18} />
              {atLimit ? 'Max in cart' : inCart ? `Add another` : 'Add'}
              <span className="sr-only"> {product.name} to cart</span>
            </button>
          ) : (
            <span className="badge badge-muted">Sold out</span>
          )}
        </div>
        {low && <p className="card-stock">Only {product.quantity} left</p>}
      </div>
    </article>
  );
}
