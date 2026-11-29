/* shopr service worker: offline browsing for the app shell and static assets.
 *
 * Safety rules:
 *  - Only same-origin GET requests are ever touched.
 *  - /graphql and /api/* (auth, cart pricing, checkout, orders, webhooks) are never
 *    intercepted or cached; they always go straight to the network.
 *  - Pages are network-first, so a new deploy is picked up as soon as you're online.
 *    The cached shell is only used when the network fails.
 *  - Hashed /assets/* files are immutable, so they're served cache-first. Images and
 *    fonts are stale-while-revalidate. Both caches are size-capped.
 *  - Bump VERSION when this file's caching logic changes; old caches are deleted on activate.
 */
const VERSION = 'v1';
const SHELL = `shopr-shell-${VERSION}`;
const STATIC = `shopr-static-${VERSION}`;
const SHELL_URL = '/index.html';
const PRECACHE = [SHELL_URL, '/manifest.webmanifest', '/favicon.svg', '/logo192.png'];
const MAX_STATIC = 120;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, STATIC]);
      for (const key of await caches.keys())
        if (key.startsWith('shopr-') && !keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

// The page asks a waiting worker to take over when the user accepts the update prompt.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

const isBypassed = (url) =>
  url.pathname === '/graphql' || url.pathname.startsWith('/graphql/') || url.pathname.startsWith('/api/');

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    // Every route serves the same SPA shell; keep the freshest copy for offline use.
    if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
      const cache = await caches.open(SHELL);
      await cache.put(SHELL_URL, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(SHELL_URL);
    return cached ?? new Response('You’re offline and this page hasn’t been saved yet.', { status: 503 });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC);
    await cache.put(request, response.clone());
    void trim(STATIC, MAX_STATIC);
  }
  return response;
}

async function staleWhileRevalidate(request, event) {
  const cached = await caches.match(request);
  const refresh = fetch(request).then(async (response) => {
    if (response.ok) {
      const cache = await caches.open(STATIC);
      await cache.put(request, response.clone());
      void trim(STATIC, MAX_STATIC);
    }
    return response;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  return refresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isBypassed(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
  } else if (url.pathname.startsWith('/images/') || /\.(png|svg|webmanifest|woff2)$/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
