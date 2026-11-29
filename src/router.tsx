import { createBrowserRouter } from 'react-router';
import { Layout, RouteError } from './App';
import Home from './pages/Home';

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
        lazy: async () => ({ Component: (await import('./pages/Product')).default }),
      },
      { path: 'login', lazy: async () => ({ Component: (await import('./pages/Login')).default }) },
      { path: 'signup', lazy: async () => ({ Component: (await import('./pages/Signup')).default }) },
      { path: 'checkout', lazy: async () => ({ Component: (await import('./pages/Checkout')).default }) },
      { path: 'success', lazy: async () => ({ Component: (await import('./pages/Success')).default }) },
      { path: 'orders', lazy: async () => ({ Component: (await import('./pages/Orders')).default }) },
      { path: '*', lazy: async () => ({ Component: (await import('./pages/NotFound')).default }) },
    ],
  },
]);
