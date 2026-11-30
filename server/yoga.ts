import { createSchema, createYoga, type Plugin } from 'graphql-yoga';
import { readSession } from './auth.js';
import type { Context } from './context.js';
import { connectDb } from './db.js';
import { env } from './env.js';
import { resolvers } from './resolvers.js';
import { typeDefs } from './schema.js';

export const CSRF_HEADER = 'x-shopr-csrf';

const pendingCookies = new WeakMap<Request, string[]>();

/** Write cookies queued by resolvers onto the outgoing response. */
const responseCookiesPlugin = (): Plugin => ({
  onResponse({ request, response }) {
    for (const cookie of pendingCookies.get(request) ?? []) response.headers.append('set-cookie', cookie);
  },
});

/**
 * CSRF: every non-GET request must carry a custom header. Browsers can't add one
 * cross-site without a CORS preflight, and this API answers no preflights.
 */
const csrfHeaderPlugin = (): Plugin => ({
  onRequest({ request, endResponse, fetchAPI }) {
    if (request.method !== 'GET' && !request.headers.has(CSRF_HEADER)) {
      endResponse(
        new fetchAPI.Response(JSON.stringify({ errors: [{ message: 'Missing CSRF header.' }] }), {
          status: 403,
          headers: { 'content-type': 'application/json' },
        }),
      );
    }
  },
});

export function createShoprYoga(graphqlEndpoint = '/graphql') {
  return createYoga<object, Context>({
    graphqlEndpoint,
    schema: createSchema<Context>({ typeDefs, resolvers }),
    cors: false,
    graphiql: env().NODE_ENV !== 'production' ? { headers: JSON.stringify({ [CSRF_HEADER]: '1' }) } : false,
    landingPage: false,
    maskedErrors: env().NODE_ENV === 'production',
    plugins: [csrfHeaderPlugin(), responseCookiesPlugin()],
    context: async ({ request }) => {
      const db = await connectDb();
      const cookies: string[] = [];
      pendingCookies.set(request, cookies);
      const url = new URL(request.url);
      return {
        db,
        request,
        userId: await readSession(request),
        setCookie: (c) => cookies.push(c),
        origin: env().APP_URL?.replace(/\/$/, '') ?? url.origin,
      };
    },
  });
}
