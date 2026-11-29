import { Link } from 'react-router';
import { PageTitle } from '../components/PageTitle';

export default function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <section className="container page narrow">
      <p className="eyebrow">Error 404</p>
      <PageTitle title="Not found">We can’t find that {what}.</PageTitle>
      <p className="lede">It may have sold out for good, or the link might be mistyped.</p>
      <div className="actions">
        <Link to="/" className="btn btn-primary" viewTransition>
          Back to the shop
        </Link>
      </div>
    </section>
  );
}
