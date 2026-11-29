import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { OrderLines } from '../components/OrderSummary';
import { PageTitle } from '../components/PageTitle';
import { RequireAuth } from '../components/RequireAuth';
import { ErrorNotice, Notice } from '../components/Status';
import { formatPrice, plural } from '../lib/format';
import { gql } from '../lib/graphql';
import { CreateCheckoutSessionDocument } from '../lib/queries';
import { selectCount, selectSubtotal, useCart } from '../store/cart';
import './Checkout.css';

function CheckoutInner() {
  const lines = useCart((s) => s.lines);
  const clear = useCart((s) => s.clear);
  const count = useCart(selectCount);
  const subtotal = useCart(selectSubtotal);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const checkout = useMutation({
    mutationFn: async () =>
      (
        await gql(CreateCheckoutSessionDocument, {
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        })
      ).createCheckoutSession,
    onSuccess: async ({ url, demo }) => {
      if (demo) {
        clear();
        await queryClient.invalidateQueries({ queryKey: ['products'] });
        const to = new URL(url, window.location.origin);
        await navigate(to.pathname + to.search, { replace: true });
      } else {
        window.location.assign(url);
      }
    },
  });

  if (lines.length === 0) {
    return (
      <>
        <PageTitle title="Checkout" />
        <div className="empty">
          <Icon name="bag" size={40} />
          <p>Your cart is empty.</p>
          <Link to="/#catalog" className="btn btn-primary">
            Start shopping
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <PageTitle title="Checkout" />
      {params.get('cancelled') && (
        <Notice>Payment was cancelled. Nothing was charged and your cart is just as you left it.</Notice>
      )}
      <div className="checkout-grid">
        <section className="panel checkout-items" aria-labelledby="items-title">
          <h2 id="items-title" className="panel-title">
            {plural(count, 'item')}
          </h2>
          <OrderLines items={lines} label="Items you’re buying" />
        </section>
        <section className="panel checkout-pay" aria-labelledby="pay-title">
          <h2 id="pay-title" className="panel-title">
            Summary
          </h2>
          <dl className="sum">
            <div>
              <dt>Subtotal</dt>
              <dd className="mono">{formatPrice(subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd className="mono">Free</dd>
            </div>
            <div className="sum-total">
              <dt>Total</dt>
              <dd className="mono">{formatPrice(subtotal)}</dd>
            </div>
          </dl>
          {checkout.error && <ErrorNotice error={checkout.error} />}
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={() => checkout.mutate()}
            disabled={checkout.isPending || checkout.isSuccess}
          >
            <Icon name="lock" />
            {checkout.isPending || checkout.isSuccess
              ? 'Opening secure checkout…'
              : `Pay ${formatPrice(subtotal)}`}
          </button>
          <p className="pay-note">
            You’ll pay on Stripe’s secure page. Test card <span className="mono">4242 4242 4242 4242</span>,
            any future date, any CVC.
          </p>
        </section>
      </div>
    </>
  );
}

export default function Checkout() {
  return (
    <div className="container page">
      <RequireAuth>
        <CheckoutInner />
      </RequireAuth>
    </div>
  );
}
