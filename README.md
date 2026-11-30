# shopr

A fast, accessible little shop: browse twelve small things, filter and search, add to a cart and pay with Stripe Checkout. Rebuilt in 2026 on a modern, fully typed stack with WCAG 2.2 AA as a hard requirement, not an afterthought.

![shopr home page](docs/screenshots/home.png)

## Stack

| Layer      | Choice                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Storefront | React 19, Vite 8, React Router 8 (lazy routes, view transitions), TypeScript 7 (strict)                 |
| Data       | TanStack Query 5 + a tiny typed GraphQL client (`TypedDocumentString` from GraphQL Codegen)             |
| Cart       | Zustand 5, persisted to `localStorage`, synced across tabs                                              |
| API        | GraphQL Yoga 6 on the Fetch API (Vercel Function or a plain Node server), typed resolvers               |
| Database   | Postgres on Neon via Drizzle ORM (typed schema, drizzle-kit migrations); PGlite in dev/test, zero setup |
| Auth       | `jose` HS256 JWT in an `HttpOnly`, `SameSite=Lax`, `__Host-` cookie; bcrypt (12 rounds)                 |
| Payments   | Stripe Checkout (server-priced line items, idempotent order recording); demo mode without keys          |
| Validation | Zod 4 schemas shared by the browser and the API                                                         |
| Quality    | oxlint (incl. `jsx-a11y`), oxfmt, Vitest 5 (+ Testing Library), Playwright + axe-core                   |

## Quick start

Requires Node 22.12+.

```sh
git clone https://github.com/leoelicos/shopr.git
cd shopr
npm install
npm run dev        # web on http://localhost:5173, API on http://localhost:3001/graphql
```

With no `.env`, the API starts a migrated, seeded in-memory Postgres (PGlite) and runs checkout in **demo mode** (orders are recorded without taking payment). Log in with the seeded demo account `pamela@testmail.com` / `password12345`, or create your own.

## Scripts

| Script                | What it does                                                                     |
| --------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`         | Vite dev server + API with hot reload                                            |
| `npm run build`       | Typecheck and build the storefront to `dist/`                                    |
| `npm start`           | Production Node server: API + built storefront on `PORT`                         |
| `npm run db:generate` | Create a SQL migration in `drizzle/` after editing `server/db/schema.ts`         |
| `npm run db:migrate`  | Apply pending migrations to `DATABASE_URL`                                       |
| `npm run db:studio`   | Browse the database with Drizzle Studio                                          |
| `npm run seed`        | Wipe and reseed `DATABASE_URL` (refuses if real accounts exist unless `--force`) |
| `npm run check`       | Typecheck, lint, format check, unit + API tests, build (what CI runs)            |
| `npm run test:e2e`    | Playwright end-to-end + axe accessibility scans (desktop and mobile)             |
| `npm run codegen`     | Regenerate GraphQL types after editing `server/schema.ts` or a query             |
| `npm run images`      | Rebuild responsive AVIF/WebP/JPEG images from `assets-src/images`                |

First time running e2e: `npx playwright install chromium`.

## Environment variables

Copy `.env.example` to `.env`. Everything is optional in development.

| Variable                | Needed in production    | Notes                                                                                                                               |
| ----------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Yes                     | Postgres connection string. On Neon use the **pooled** string (`-pooler` host, `sslmode=require`). Empty in dev = in-memory PGlite. |
| `SESSION_SECRET`        | Yes (≥ 32 chars)        | Signs the session JWT. `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`                                        |
| `STRIPE_SECRET_KEY`     | For real payments       | `sk_test_…` or `sk_live_…`. Empty = demo checkout. No publishable key is needed (hosted Checkout).                                  |
| `STRIPE_WEBHOOK_SECRET` | Recommended with Stripe | `whsec_…` signing secret for `/api/stripe-webhook`. Without it, orders are still recorded when the shopper lands on `/success`.     |
| `APP_URL`               | Recommended             | Public origin used for Stripe success/cancel URLs. Defaults to the request origin.                                                  |
| `PORT`                  | No                      | Port for `npm start` / the dev API. Default `3001`.                                                                                 |

## Deploying to Vercel

1. Import the repo in Vercel (framework preset **Vite** is picked up from `vercel.json`).
2. Add `DATABASE_URL`, `SESSION_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `APP_URL` in Project → Settings → Environment Variables.
3. Migrate and seed the database once: `DATABASE_URL=… npm run db:migrate && DATABASE_URL=… npm run seed`.
4. Deploy. `api/graphql.ts` and `api/stripe-webhook.ts` run as Vercel Functions; `/graphql` is rewritten to it and every other path falls back to the SPA.

Connections use `pg` with a small pool registered via `attachDatabasePool` (Vercel Fluid compute closes idle clients before an instance suspends). Neon scales to zero, so the first request after a while can take a second longer.

## Database

The schema is in `server/db/schema.ts`: `users`, `categories`, `products`, `orders` and `order_items`, with UUID keys, foreign keys and check constraints (price ≥ 99¢, stock ≥ 0, quantity ≥ 1). Email is unique case-insensitively (`lower(email)` index).

- Prices and stock always come from the database, never the client.
- An order is recorded in one transaction: `insert … on conflict (checkout_session_id) do nothing`, then the line items, then a stock decrement. Running it again for the same Stripe session (webhook retry + success page) does nothing.
- Change the schema with `npm run db:generate`, commit the SQL in `drizzle/`, then `npm run db:migrate`. CI fails if the schema and migrations drift.

## Stripe webhook

Orders are recorded idempotently (once per Checkout Session) from two places: the `/success` page, and the webhook at `POST /api/stripe-webhook`, which covers shoppers who close the tab after paying.

1. Stripe Dashboard → Developers → Webhooks → **Add endpoint**: `https://<your-domain>/api/stripe-webhook`.
2. Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
3. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

Every request's `Stripe-Signature` is verified against the raw body. The session is then re-fetched from Stripe, so only paid, trusted data is recorded. Locally: `stripe listen --forward-to localhost:3001/api/stripe-webhook`.

## Offline and install (PWA)

Production builds register a small, hand-written service worker (`public/sw.js`) and ship a web app manifest, so shopr can be installed and browsed offline.

- **Never cached:** `/graphql` and `/api/*` (auth, prices, checkout, orders, webhooks) and anything that isn't a same-origin `GET`.
- **Pages are network-first.** A new deploy shows up as soon as you're online; the cached shell is only a fallback.
- Hashed `/assets/*` are cache-first; images and fonts are stale-while-revalidate. Both caches are size-capped.
- Route chunks are prefetched when the browser is idle, so pages you haven't opened yet still work offline.
- When a new service worker is ready, a polite "Reload to update" prompt appears. Nothing reloads without asking.
- Offline, a banner explains that log in and checkout need a connection.
- To turn it off, delete `registerServiceWorker()` from `src/main.tsx` and ship a no-op `sw.js` (or unregister it in DevTools → Application).

## Screenshots

|                                                                    |                                                  |
| ------------------------------------------------------------------ | ------------------------------------------------ |
| ![Catalog filtered to toys](docs/screenshots/catalog-filtered.png) | ![Product page](docs/screenshots/product.png)    |
| ![Cart dialog](docs/screenshots/cart.png)                          | ![Checkout](docs/screenshots/checkout.png)       |
| ![Signup with error summary](docs/screenshots/signup-errors.png)   | ![Order confirmed](docs/screenshots/success.png) |

<p>
  <img src="docs/screenshots/mobile-dark-home.png" alt="Home on a phone in dark mode" width="260" />
  <img src="docs/screenshots/mobile-dark-product.png" alt="Product page on a phone in dark mode" width="260" />
</p>

Regenerate with `npm run build && npm start`, then `npm run screenshots`.

## Accessibility

Target: **WCAG 2.2 AA**, verified by axe on every page in light and dark mode, on desktop and mobile, in CI.

- Skip link, landmarks, one `h1` per page; focus moves to the new page's heading on every route change.
- Native `<dialog>` cart: focus trap, `Escape`, inert background and focus return for free.
- One polite live region announces cart changes and filter result counts.
- Forms: visible labels, `autocomplete`, hints and errors tied with `aria-describedby`, `aria-invalid`, and a focused error summary linking to each field.
- Filters are real form controls (radio chips, select, checkbox) inside a `<search>` landmark; state lives in the URL.
- Accessible names match visible labels (2.5.3); 44px+ targets (2.5.8); focus always visible (2.4.7, 2.4.11).
- Colour pairs checked for AA (most AAA) in both themes; respects `prefers-reduced-motion`, `prefers-color-scheme` and forced colours.

## Project layout

```
src/        React storefront (pages, components, store, typed queries)
server/     GraphQL schema, resolvers, models, auth, checkout, Node server
api/        Vercel Function entry
shared/     Zod schemas and helpers used by both sides
e2e/        Playwright + axe specs
public/     Static assets and generated responsive images
```

## License

[MIT](./LICENSE)
