# Blood Donation & Emergency Assistance — Frontend

A Next.js web app that connects blood recipients with donors during emergencies. It has separate workspaces for **Admin**, **Donor** and **Recipient**, and optional transport contributions through **Stripe Checkout (test mode)**.

It consumes the Express REST API in the companion backend project (`server/`). See the backend README for API setup and the endpoint reference.

## Live demo

| | URL |
| --- | --- |
| **Frontend** | [https://blood-emergency-web.vercel.app](https://blood-emergency-web.vercel.app) |
| **Backend API** | [https://blood-donation-one-ecru.vercel.app](https://blood-donation-one-ecru.vercel.app) |

Open the [login page](https://blood-emergency-web.vercel.app/login) and use a one-click **demo login** button, or see [demo accounts](#demo-accounts).

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Demo accounts](#demo-accounts)
- [Pages](#pages)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Scripts and testing](#scripts-and-testing)
- [Payments (Stripe test mode)](#payments-stripe-test-mode)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Further documentation](#further-documentation)

---

## Features

**Public**
- Home page with a live preview of blood requests, plus About and How It Works pages
- Request list with search, filters, sorting and pagination kept in the URL
- Request details that show public information only

**Sign-in**
- Registration for donors and recipients, and email/password login
- One-click demo login for all three roles
- Session cookies that are HTTP-only, with automatic session refresh
- Protected routes and role-based navigation

**Recipient**
- Overview of own requests
- Step-by-step request creation, plus editing, cancelling and deleting
- Compatible donor matching by distance, and completing or cancelling donor assignments
- Transport contributions, payment history and payment details
- Profile management

**Donor**
- Dashboard with eligibility and donation history
- Request acceptance, and completing or cancelling assignments
- Profile management with an optimistic availability switch (rolls back if saving fails)

**Admin**
- Statistics with lazy-loaded charts and matching data tables
- User blocking and unblocking, and audit logs
- Blood request creation, editing and deletion
- Transport contributions

---

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 with React Compiler |
| Language | TypeScript (strict) |
| Styling and UI | Tailwind CSS 4, shadcn-style components on Radix UI, Lucide icons |
| Forms and validation | React Hook Form, Zod |
| Server data | Server Components with typed API adapters |
| Client data | TanStack Query (identity-scoped cache, optimistic availability) |
| Client state | Zustand (navigation drawer) |
| Charts | Recharts, loaded with `next/dynamic` |
| Testing | Playwright |

---

## Getting started

### Requirements
- Node.js 20.9 or later (developed with Node.js 24)
- npm
- The backend API running with a database that has the demo accounts

### 1. Start the backend
Follow the backend README. The examples below assume it runs at `http://localhost:5000`.

### 2. Install and configure the frontend
From the frontend directory:

```bash
npm ci
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env`.

Set at least these two values in `.env`:

```env
API_BASE_URL=http://localhost:5000/api/v1
APP_ORIGIN=http://localhost:3000
```

`.env.example` uses port `13034` for the API. Change it to the port **your** backend uses.

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm run start
```

The build downloads Google Fonts, so it needs network access.

---

## Environment variables

All of these are **server-only**. Never add the `NEXT_PUBLIC_` prefix to them.

| Variable | Required | Description |
| --- | --- | --- |
| `API_BASE_URL` | Yes | Backend API root, ending in `/api/v1`. No credentials, query or fragment. |
| `APP_ORIGIN` | Yes | The exact address of this frontend, with no trailing slash. Requests from other origins are rejected. |
| `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | No | Override the admin demo login |
| `DEMO_DONOR_EMAIL`, `DEMO_DONOR_PASSWORD` | No | Override the donor demo login |
| `DEMO_RECIPIENT_EMAIL`, `DEMO_RECIPIENT_PASSWORD` | No | Override the recipient demo login |

- `APP_ORIGIN` must match the address in your browser. If the app runs on port 3001, use `http://localhost:3001`.
- The backend's `FRONTEND_URL` must use the same address, or Stripe returns users to the wrong place.
- No Stripe key is needed in the frontend.
- `CHECKOUT_TEST_ORIGIN` is for automated tests only. **Never set it in development or production.**

---

## Demo accounts

The login page has a one-click button for each role. These are the backend's **seed** credentials:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@bloodemergency.org` | `Admin@123456` |
| Donor | `donor@bloodemergency.org` | `Donor@123456` |
| Recipient | `recipient@bloodemergency.org` | `Recipient@123456` |

All three demo logins passed `check:demo-logins` on the [live site](https://blood-emergency-web.vercel.app) on 27 November 2026, including HTTP-only cookies and access to each role's workspace. On your own setup, they work only if your database has these accounts with these passwords. If yours differ, set the `DEMO_*` variables.

With the app running, check all three. In PowerShell:

```powershell
$env:DEMO_CHECK_ORIGIN = "http://localhost:3000"
npm run check:demo-logins
```

---

## Pages

| Access | Routes |
| --- | --- |
| Public | `/`, `/about`, `/how-it-works`, `/requests`, `/requests/[id]` |
| Sign-in | `/login`, `/register`, `/session/recovery` |
| Recipient | `/recipient`, `/recipient/profile`, `/recipient/requests`, `/recipient/requests/new`, `/recipient/requests/[id]`, `/recipient/requests/[id]/edit`, `/recipient/requests/[id]/contribute`, `/recipient/payments`, `/recipient/payments/[id]` |
| Donor | `/donor`, `/donor/history`, `/donor/profile` |
| Admin | `/admin`, `/admin/users`, `/admin/audit-logs`, `/admin/requests`, `/admin/requests/new`, `/admin/requests/[id]`, `/admin/requests/[id]/edit`, `/admin/requests/[id]/contribute` |
| Payment results (signed-in payer or admin) | `/payment/success`, `/payment/cancel`, `/payment/failure` |

---

## Architecture

### How a request flows

```text
Reading:  Browser → Server Component → typed server adapter → Express API
Changing: Browser → same-origin /api route handler → Express API
```

- The browser doesn't call the Express API directly, and the API address is never sent to it.
- Backend tokens are stored in **HTTP-only cookies**, not in browser storage.
- API responses are validated with Zod. Client-facing handlers return only the fields the browser needs.

### Server and Client Components
Pages and layouts are **Server Components** by default. `"use client"` is used where interaction is needed, such as forms, URL filters, the navigation drawer, optimistic updates and charts.

Routes use App Router files such as `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx` and `not-found.tsx`.

### Authentication and authorization
1. `proxy.ts` (the Next.js 16 replacement for middleware) checks whether session cookies exist on `/admin`, `/donor` and `/recipient` routes, and redirects signed-out users.
2. The server then verifies the current user, role and account status through `/users/me`.
3. The backend enforces role and ownership rules on the data itself.

Hiding a menu item is only a convenience, not a security control.

### State ownership
| State | Where it lives |
| --- | --- |
| Search, filters, sorting, pagination | URL parameters |
| Page data | Server Components |
| Interactive cached data | TanStack Query, cleared when the signed-in identity changes |
| Navigation drawer | Zustand |
| Form input | React Hook Form |

---

## Project structure

```text
app/
  (public)/       Public pages and payment results
  (auth)/         Login, registration, session recovery
  (workspace)/    Admin, donor and recipient pages
  api/            Same-origin route handlers
features/         Code grouped by domain: admin, auth, donations,
                  payments, profile, requests
components/
  ui/             Base UI components
  shared/         Reusable layouts, navigation, forms, states
  providers/      Client providers
lib/
  api/            API transport, errors, shared contracts
  auth/           Sessions, cookies, guards, return URLs
  query/          TanStack Query setup
stores/           Zustand stores
tests/            Playwright tests and a fixture backend
docs/             Feature notes and verification records
scripts/          API, session and demo-login checks
proxy.ts          Route protection
```

---

## Scripts and testing

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate route types and run TypeScript |
| `npm run test:api` | API adapter tests |
| `npm run test:ui` | UI component and navigation tests |
| `npm run test:session` | Main feature tests against a fixture backend |
| `npm run check:api` | Smoke test against a running backend (needs `API_BASE_URL`) |
| `npm run check:session` | Session check (needs `SESSION_TEST_ORIGIN`, `DEMO_EMAIL`, `DEMO_PASSWORD`) |
| `npm run check:demo-logins` | Check the demo logins (needs `DEMO_CHECK_ORIGIN`) |

Install the test browser once:

```bash
npx playwright install chromium
```

**Build first.** The UI and session tests run against the production build:

```bash
npm run lint
npm run typecheck
npm run build
npm run test:api
npm run test:ui
npm run test:session
```

The session tests use ports `3101` and `13035`. Set `NEXT_DIST_DIR` for a separate build folder if you don't want to overwrite the one your development server uses.

### Live backend tests
These use your **real** backend and database, and some **create or change records**. Use development data only.

```powershell
$env:PUBLIC_TEST_API_URL = "http://localhost:5000/api/v1"
npx playwright test --config playwright.public-live.config.ts payments-history
```

They use port `3102` and default to an API on port `13034` if `PUBLIC_TEST_API_URL` is not set. Tests that create Stripe test checkouts also require `LIVE_STRIPE=1`.

---

## Payments (Stripe test mode)

Contributions toward emergency transport are optional. They never affect a blood request or a donor's ability to accept it.

1. A recipient or admin chooses **Contribute to transport** on a request.
2. The app creates the payment through the backend and redirects to Stripe Checkout. A repeated or unconfirmed submission reuses the same attempt key.
3. Stripe returns the user to a result page.
4. The page shows the **backend's** payment status. Opening a success URL doesn't mark a payment as paid.

Pending payments are checked automatically for about 30 seconds, then can be checked manually. The user can also cancel an unpaid checkout.

| Test card | Result |
| --- | --- |
| `4242 4242 4242 4242` | Success |
| `4000 0000 0000 9995` | Declined; the payment stays pending until retried, cancelled or expired |

Use any future expiry date and any CVC. Stripe keys and the webhook are configured in the **backend**. See [payment history and outcomes](docs/payments-history.md) for setup.

---

## Deployment

The frontend needs a host that runs Next.js server code, such as Vercel. A static export won't work.

The live frontend runs on Vercel at [blood-emergency-web.vercel.app](https://blood-emergency-web.vercel.app).

1. Deploy a compatible backend over HTTPS first.
2. In the frontend project's environment variables, set:
   ```env
   APP_ORIGIN=https://blood-emergency-web.vercel.app
   API_BASE_URL=https://blood-donation-one-ecru.vercel.app/api/v1
   ```
   `APP_ORIGIN` has no trailing slash.
3. Set the backend's `FRONTEND_URL` to `https://blood-emergency-web.vercel.app`.
4. Register the Stripe webhook on the backend in test mode.
5. Redeploy after changing any environment variable.
6. Check the demo logins, protected links and a test payment on the live site.

**"Untrusted request origin" error:** `APP_ORIGIN` doesn't match the address in the browser. Use the production address; Vercel preview addresses are rejected.

> **Before deploying the backend:** its `/auth/google-login` route accepts unverified tokens beginning with `demo_google_token_`, which allows signing in as any account by email. Remove that fallback or disable the route first.

---

## Known limitations

- **No logout button yet.** Logout logic and its route exist, but nothing in the UI uses them. To switch accounts, use the demo login on `/login` or clear the site cookies.
- **No Google sign-in** in the frontend.
- **Payments:** as of 27 November 2026, the live backend reports that the Stripe webhook is not configured. A successful payment confirmed by the webhook and a real declined card have not been recorded as verified.
- **Intermittent test failure:** in some full test runs, page content didn't appear within 5 seconds after navigation. The affected tests passed when repeated alone. The cause is unknown.
- **No final audit:** performance, accessibility and the complete cross-role workflow have not had a final review.

---

## Further documentation

Some notes in `docs/` describe the project at the time a feature was built.

| Topic | Documents |
| --- | --- |
| Foundations | [Architecture](docs/architecture.md), [design system](docs/design-system.md), [navigation](docs/navigation.md), [error recovery](docs/recovery.md) |
| API and sessions | [API and query](docs/api-query.md), [sessions](docs/sessions.md), [authentication](docs/authentication.md), [role access](docs/role-access.md) |
| Public pages | [Home](docs/home.md), [request list](docs/request-listing.md), [filters](docs/request-filters.md), [request details](docs/request-detail.md) |
| Recipient | [Overview](docs/recipient-overview.md), [create requests](docs/request-creation.md), [donor matching](docs/donor-matching.md), [profile](docs/recipient-profile.md) |
| Donor | [Dashboard and history](docs/donor-dashboard-history.md), [profile](docs/donor-profile.md), [actions](docs/donor-actions.md) |
| Admin | [Overview](docs/admin-overview.md), [moderation](docs/admin-moderation.md), [requests](docs/admin-requests.md) |
| Payments | [Contributions](docs/payments-contribute.md), [history and outcomes](docs/payments-history.md) |
