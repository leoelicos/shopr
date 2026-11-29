/** Vercel Function: the GraphQL API, reached via the /graphql rewrite in vercel.json. */
import { createShoprYoga } from '../server/yoga.js';

const yoga = createShoprYoga('/graphql');

export const config = { maxDuration: 30 };

/** Normalise /api/graphql and the rewritten /graphql to one endpoint for Yoga. */
async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== '/graphql') {
    url.pathname = '/graphql';
    const body =
      request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer();
    request = new Request(url, { method: request.method, headers: request.headers, body });
  }
  return yoga.fetch(request);
}

export const GET = handle;
export const POST = handle;
