# shopr

A fast, accessible little shop: browse twelve small things, filter and search, add to a cart and pay with Stripe Checkout. Rebuilt in 2026 on a modern, fully typed stack with WCAG 2.2 AA as a hard requirement, not an afterthought.

## Stack

| Layer      | Choice                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Storefront | React 19, Vite 8, React Router 8 (lazy routes, view transitions), TypeScript 7 (strict)        |
| Data       | TanStack Query 5 + a tiny typed GraphQL client (`TypedDocumentString` from GraphQL Codegen)    |
| Cart       | Zustand 5, persisted to `localStorage`, synced across tabs                                     |
| API        | GraphQL Yoga 6 on the Fetch API (Vercel Function or a plain Node server), typed resolvers      |
| Database   | MongoDB via Mongoose 9 (in-memory MongoDB in dev/test, zero setup)                             |
| Auth       | `jose` HS256 JWT in an `HttpOnly`, `SameSite=Lax`, `__Host-` cookie; bcrypt (12 rounds)        |
| Payments   | Stripe Checkout (server-priced line items, idempotent order recording); demo mode without keys |
| Validation | Zod 4 schemas shared by the browser and the API                                                |
| Quality    | oxlint (incl. `jsx-a11y`), oxfmt, Vitest 5 (+ Testing Library), Playwright + axe-core          |

## Quick start

Requires Node 22.12+.

```sh
git clone https://github.com/leoelicos/shopr.git
cd shopr
npm install
npm run dev        # web on http://localhost:5173, API on http://localhost:3001/graphql
```

With no `.env`, the API starts a seeded in-memory MongoDB and runs checkout in **demo mode** (orders are recorded without taking payment). Log in with the seeded demo account `pamela@testmail.com` / `password12345`, or create your own.

## Scripts

| Script             | What it does                                                          |
| ------------------ | --------------------------------------------------------------------- |
| `npm run dev`      | Vite dev server + API with hot reload                                 |
| `npm run build`    | Typecheck and build the storefront to `dist/`                         |
| `npm start`        | Production Node server: API + built storefront on `PORT`              |
| `npm run seed`     | Wipe and reseed the database at `MONGODB_URI`                         |
| `npm run check`    | Typecheck, lint, format check, unit + API tests, build (what CI runs) |
| `npm run test:e2e` | Playwright end-to-end + axe accessibility scans (desktop and mobile)  |
| `npm run codegen`  | Regenerate GraphQL types after editing `server/schema.ts` or a query  |
| `npm run images`   | Rebuild responsive AVIF/WebP/JPEG images from `assets-src/images`     |

First time running e2e: `npx playwright install chromium`.

## Environment variables

Copy `.env.example` to `.env`. Everything is optional in development.

| Variable            | Needed in production | Notes                                                                                              |
| ------------------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`       | Yes                  | MongoDB Atlas (or any MongoDB) connection string. Empty in dev = in-memory database.               |
| `SESSION_SECRET`    | Yes (≥ 32 chars)     | Signs the session JWT. `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`       |
| `STRIPE_SECRET_KEY` | For real payments    | `sk_test_…` or `sk_live_…`. Empty = demo checkout. No publishable key is needed (hosted Checkout). |
| `APP_URL`           | Recommended          | Public origin used for Stripe success/cancel URLs. Defaults to the request origin.                 |
| `PORT`              | No                   | Port for `npm start` / the dev API. Default `3001`.                                                |

## Deploying to Vercel

1. Import the repo in Vercel (framework preset **Vite** is picked up from `vercel.json`).
2. Add `MONGODB_URI`, `SESSION_SECRET`, `STRIPE_SECRET_KEY` and `APP_URL` in Project → Settings → Environment Variables.
3. Seed the database once: `MONGODB_URI=… npm run seed`.
4. Deploy. `api/graphql.ts` runs as a Vercel Function; `/graphql` is rewritten to it and every other path falls back to the SPA.

Atlas tip: allow Vercel's egress (or `0.0.0.0/0` with a strong password) in Network Access.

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
