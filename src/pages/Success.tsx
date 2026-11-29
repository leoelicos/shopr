import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { OrderLines } from '../components/OrderSummary';
import { PageTitle } from '../components/PageTitle';
import { RequireAuth } from '../components/RequireAuth';
import { ErrorNotice, Loading } from '../components/Status';
import { formatDate, formatPrice } from '../lib/format';
import { gql } from '../lib/graphql';
import { CheckoutResultDocument } from '../lib/queries';
import { useCart } from '../store/cart';
import './Checkout.css';

function SuccessInner({ sessionId }: { sessionId: string }) {
  const clear = useCart((s) => s.clear);
  const {
    data: order,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: ['checkout', sessionId],
    queryFn: async () => (await gql(CheckoutResultDocument, { sessionId })).checkoutResult,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (order) clear();
  }, [order, clear]);

  if (isPending) return <Loading label="Confirming your payment…" />;
  if (error) return <ErrorNotice error={error} onRetry={() => void refetch()} />;
  if (!order) {
    return (
      <>
        <PageTitle title="Payment not confirmed" />
        <p className="lede">
          We couldn’t confirm this payment yet. If you were charged, it will show in your orders shortly.
        </p>
        <div className="actions">
          <Link to="/orders" className="btn btn-primary">
            View orders
          </Link>
          <Link to="/checkout" className="btn">
            Back to checkout
          </Link>
        </div>
      </>
    );
  }

  return (
    <div className="success">
      <div className="success-badge" aria-hidden="true">
        ✓
      </div>
      <p className="eyebrow">Order confirmed</p>
      <PageTitle title="Thank you">Thank you! Your order is in.</PageTitle>
      <p className="lede">
        Placed {formatDate(order.purchasedAt)} · total{' '}
        <span className="mono">{formatPrice(order.totalCents)}</span>
      </p>
      <section className="panel" aria-labelledby="success-items">
        <h2 id="success-items" className="panel-title">
          What you bought
        </h2>
        <OrderLines items={order.items} label="Items in this order" />
      </section>
      <div className="actions">
        <Link to="/orders" className="btn btn-primary">
          See all orders
        </Link>
        <Link to="/" className="btn">
          Keep shopping
        </Link>
      </div>
    </div>
  );
}

export default function Success() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  return (
    <div className="container page narrow">
      <RequireAuth>
        {sessionId ? (
          <SuccessInner sessionId={sessionId} />
        ) : (
          <>
            <PageTitle title="No order to show" />
            <Link to="/orders">Go to your orders</Link>
          </>
        )}
      </RequireAuth>
    </div>
  );
}
