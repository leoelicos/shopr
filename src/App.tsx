import { useEffect, useRef } from 'react';
import {
  isRouteErrorResponse,
  Link,
  Outlet,
  ScrollRestoration,
  useLocation,
  useRouteError,
} from 'react-router';
import { AppStatus } from './components/AppStatus';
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
      <AppStatus />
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

const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|error loading dynamically/i;
const RELOAD_KEY = 'shopr-chunk-reload';

export function RouteError() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const chunkFailed = error instanceof Error && CHUNK_ERROR.test(error.message);
  const offline = chunkFailed && !navigator.onLine;
  if (import.meta.env.DEV) console.error(error);

  // Online + missing chunk usually means a new deploy replaced the old files: reload once.
  useEffect(() => {
    if (chunkFailed && navigator.onLine && !sessionStorage.getItem(RELOAD_KEY)) {
      sessionStorage.setItem(RELOAD_KEY, '1');
      window.location.reload();
    }
  }, [chunkFailed]);

  if (offline) {
    return (
      <Shell>
        <section className="container page narrow">
          <p className="eyebrow">Offline</p>
          <PageTitle title="You’re offline">This page isn’t saved for offline use yet.</PageTitle>
          <p className="lede">Reconnect and try again, or go back to a page you’ve already visited.</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        </section>
      </Shell>
    );
  }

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
