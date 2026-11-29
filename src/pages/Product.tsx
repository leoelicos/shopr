import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Icon } from '../components/Icon';
import { PageTitle } from '../components/PageTitle';
import { ProductImage } from '../components/ProductImage';
import { QuantityStepper } from '../components/QuantityStepper';
import { ErrorNotice, Loading } from '../components/Status';
import { formatPrice } from '../lib/format';
import { gql } from '../lib/graphql';
import { ProductDocument } from '../lib/queries';
import { useAddToCart } from '../lib/useAddToCart';
import { vtName } from '../lib/viewTransition';
import { announce } from '../store/announcer';
import { maxQuantity, useCart } from '../store/cart';
import NotFound from './NotFound';
import './Product.css';

export default function Product() {
  const { slug = '' } = useParams();
  const {
    data: product,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => (await gql(ProductDocument, { slug })).product,
  });
  const [qty, setQty] = useState(1);
  const addToCart = useAddToCart();
  const openCart = useCart((s) => s.open);
  const inCart = useCart((s) => s.lines.find((l) => l.productId === product?.id)?.quantity ?? 0);

  if (isPending) return <Loading label="Loading product…" />;
  if (error)
    return (
      <div className="container page">
        <ErrorNotice error={error} onRetry={() => void refetch()} />
      </div>
    );
  if (!product) return <NotFound what="product" />;

  const room = Math.max(0, maxQuantity(product.quantity) - inCart);
  const max = Math.max(1, room);
  const value = Math.min(qty, max);

  return (
    <article className="container page product">
      <Link to="/#catalog" className="back-link" viewTransition>
        <Icon name="back" size={18} /> All products
      </Link>
      <div className="product-grid">
        <ProductImage
          image={product.image}
          alt={product.imageAlt}
          sizes="(min-width: 900px) 560px, 92vw"
          priority
          className="product-img"
          transitionName={vtName(product.slug)}
        />
        <div className="product-info">
          <p className="eyebrow">
            <Link to={`/?category=${product.category.slug}#catalog`}>{product.category.name}</Link>
          </p>
          <PageTitle title={product.name} className="product-title" />
          <p className="product-tagline">{product.tagline}</p>
          <p className="product-price mono">
            <span className="sr-only">Price: </span>
            {formatPrice(product.priceCents)}
          </p>
          <p
            className={`stock ${product.inStock ? (product.quantity <= 5 ? 'stock-low' : 'stock-ok') : 'stock-out'}`}
          >
            <span className="stock-dot" aria-hidden="true" />
            {product.inStock
              ? product.quantity <= 5
                ? `Only ${product.quantity} left in stock`
                : 'In stock, ships today'
              : 'Sold out'}
          </p>

          {product.inStock && (
            <div className="buy">
              {room > 0 ? (
                <>
                  <QuantityStepper
                    value={value}
                    max={max}
                    label={product.name}
                    onChange={(q) => {
                      setQty(q);
                      announce(`Quantity ${q}.`);
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    onClick={() => {
                      addToCart(product, value);
                      setQty(1);
                    }}
                  >
                    <Icon name="cart" /> Add to cart · {formatPrice(product.priceCents * value)}
                  </button>
                </>
              ) : (
                <p className="buy-note">You have the most we can sell of this in your cart.</p>
              )}
              {inCart > 0 && (
                <button type="button" className="btn btn-ghost" onClick={openCart} aria-haspopup="dialog">
                  {inCart} in cart · View cart
                </button>
              )}
            </div>
          )}

          <div className="product-desc">
            <h2 className="sr-only">Description</h2>
            <p>{product.description}</p>
          </div>
          <ul className="perks" aria-label="Good to know">
            <li>
              <Icon name="check" size={18} /> Free shipping on every order
            </li>
            <li>
              <Icon name="lock" size={18} /> Secure checkout with Stripe
            </li>
          </ul>
        </div>
      </div>
    </article>
  );
}
