import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { OrderLines } from '../components/OrderSummary';
import { PageTitle } from '../components/PageTitle';
import { RequireAuth } from '../components/RequireAuth';
import { ErrorNotice, Loading } from '../components/Status';
import { formatDate, formatPrice, plural } from '../lib/format';
import { gql } from '../lib/graphql';
import { OrdersDocument } from '../lib/queries';
import './Checkout.css';

function OrdersInner() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await gql(OrdersDocument)).me,
  });
  if (isPending) return <Loading label="Loading your orders…" />;
  if (error) return <ErrorNotice error={error} onRetry={() => void refetch()} />;
  const orders = data?.orders ?? [];

  if (orders.length === 0) {
    return (
      <div className="empty">
        <Icon name="bag" size={40} />
        <p>No orders yet. When you buy something it will show up here.</p>
        <Link to="/#catalog" className="btn btn-primary">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <ol className="orders" aria-label="Your orders, newest first">
      {orders.map((o) => {
        const headingId = `order-${o.id}`;
        return (
          <li key={o.id}>
            <article className="panel order" aria-labelledby={headingId}>
              <header className="order-head">
                <h2 id={headingId} className="panel-title">
                  <time dateTime={o.purchasedAt}>{formatDate(o.purchasedAt)}</time>
                </h2>
                <p className="mono order-meta">
                  {plural(o.itemCount, 'item')} · {formatPrice(o.totalCents)}
                </p>
              </header>
              <OrderLines items={o.items} label={`Items ordered ${formatDate(o.purchasedAt)}`} />
            </article>
          </li>
        );
      })}
    </ol>
  );
}

export default function Orders() {
  return (
    <div className="container page narrow">
      <PageTitle title="Your orders" />
      <RequireAuth>
        <OrdersInner />
      </RequireAuth>
    </div>
  );
}
