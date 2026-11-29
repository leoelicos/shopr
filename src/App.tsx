import { useEffect, useRef } from 'react';
import {
  isRouteErrorResponse,
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useRouteError,
} from 'react-router';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LiveRegion } from './components/LiveRegion';
import { PageTitle } from './components/PageTitle';

/**
 * After client-side navigation, move focus to the new page's h1 (or <main>) so
 * screen reader and keyboard users land at the start of the new content.
 */
function useRouteFocus() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let tries = 0;
    let raf = 0;
    const focus = () => {
      const target = document.querySelector<HTMLElement>('main [data-route-focus]');
      if (target) return target.focus({ preventScroll: true });
      // Lazy routes and data may still be loading: retry briefly, then fall back to <main>.
      if (tries++ < 30) raf = requestAnimationFrame(focus);
      else document.getElementById('main')?.focus({ preventScroll: true });
    };
    raf = requestAnimationFrame(focus);
    return () => cancelAnimationFrame(raf);
  }, [pathname]);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <LiveRegion />
    </>
  );
}

export function Layout() {
  useRouteFocus();
  return (
    <Shell>
      <Outlet />
      <ScrollRestoration />
    </Shell>
  );
}

export function RouteError() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  if (import.meta.env.DEV) console.error(error);
  return (
    <Shell>
      <section className="container page narrow">
        <p className="eyebrow">Error {status}</p>
        <PageTitle title="Something broke">Something broke on our side.</PageTitle>
        <p className="lede">Try reloading the page. If it keeps happening, the shop may be updating.</p>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <Link to="/" className="btn" reloadDocument>
            Back to the shop
          </Link>
        </div>
      </section>
    </Shell>
  );
}
