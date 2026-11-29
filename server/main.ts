/**
 * Standalone Node server: GraphQL API at /graphql and, when `dist/` exists,
 * the built storefront with SPA fallback. Used by `npm run dev:api`,
 * `npm start` and the Playwright suite. On Vercel, api/graphql.ts is used instead.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

try {
  process.loadEnvFile();
} catch {
  /* no .env file: fine */
}

const { env } = await import('./env.js');
const { connectDb } = await import('./db.js');
const { createShoprYoga } = await import('./yoga.js');
const { handleStripeWebhook } = await import('./webhook.js');

const yoga = createShoprYoga();
const dist = resolve(import.meta.dirname, '../dist');
const hasDist = existsSync(join(dist, 'index.html'));

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "frame-ancestors 'none'",
};

/** Bridge Node's req/res to the Fetch-style webhook handler (raw body preserved for signature checks). */
async function webhook(req: IncomingMessage, res: ServerResponse) {
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks);
    const response = await handleStripeWebhook(
      new Request(new URL(req.url ?? '/', 'http://localhost'), {
        method: req.method ?? 'GET',
        headers,
        body,
      }),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers)).end(await response.text());
  } catch (error) {
    console.error('[webhook]', error);
    res.writeHead(500, { 'content-type': 'application/json' }).end('{"error":"Webhook handler failed."}');
  }
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname.startsWith('/graphql')) return void yoga(req, res);
  if (url.pathname === '/api/stripe-webhook') return void webhook(req, res);

  if (!hasDist) {
    res
      .writeHead(404, { 'content-type': 'text/plain' })
      .end('API only. Run `npm run build` to serve the storefront.');
    return;
  }

  const safe = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(dist, safe);
  const isFile = file.startsWith(dist) && existsSync(file) && statSync(file).isFile();
  if (!isFile) file = join(dist, 'index.html');

  const immutable = safe.startsWith('/assets/');
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  createReadStream(file).pipe(res);
});

await connectDb();
const port = env().PORT;
server.listen(port, () => {
  console.info(
    `[api] GraphQL ready at http://localhost:${port}/graphql${hasDist ? ` · storefront at http://localhost:${port}` : ''}`,
  );
});
