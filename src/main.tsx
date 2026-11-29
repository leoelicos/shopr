import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { GraphQLRequestError } from './lib/graphql';
import { registerServiceWorker } from './lib/pwa';
import { prefetchRoutes, router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Don't hammer the API for errors a retry can't fix.
      retry: (count, error) =>
        count < 2 &&
        !(
          error instanceof GraphQLRequestError &&
          error.code !== 'NETWORK' &&
          !error.code?.startsWith('HTTP_5')
        ),
    },
  },
});

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

registerServiceWorker();
if (import.meta.env.PROD) window.addEventListener('load', prefetchRoutes);
