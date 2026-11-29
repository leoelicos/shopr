import { createBrowserRouter } from 'react-router';
import { Layout, RouteError } from './App';
import Home from './pages/Home';

const pages = {
  product: () => import('./pages/Product'),
  login: () => import('./pages/Login'),
  signup: () => import('./pages/Signup'),
  checkout: () => import('./pages/Checkout'),
  success: () => import('./pages/Success'),
  orders: () => import('./pages/Orders'),
  notFound: () => import('./pages/NotFound'),
};

/** Warm every route chunk when the browser is idle: instant navigation, and offline-ready via the service worker. */
const loadAll = () => Object.values(pages).forEach((load) => void load().catch(() => undefined));

export function prefetchRoutes(): void {
  if ('requestIdleCallback' in window) requestIdleCallback(loadAll, { timeout: 4000 });
  else setTimeout(loadAll, 2000);
}

/** Home ships in the main bundle; every other route is code-split. */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteError,
    children: [
      { index: true, Component: Home },
      {
        path: 'products/:slug',
        lazy: async () => ({ Component: (await pages.product()).default }),
      },
      { path: 'login', lazy: async () => ({ Component: (await pages.login()).default }) },
      { path: 'signup', lazy: async () => ({ Component: (await pages.signup()).default }) },
      { path: 'checkout', lazy: async () => ({ Component: (await pages.checkout()).default }) },
      { path: 'success', lazy: async () => ({ Component: (await pages.success()).default }) },
      { path: 'orders', lazy: async () => ({ Component: (await pages.orders()).default }) },
      { path: '*', lazy: async () => ({ Component: (await pages.notFound()).default }) },
    ],
  },
]);
