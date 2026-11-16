# Phase 2A: API and Query foundation

Phase 2B implements the same-origin session handlers and adds one-attempt 401
recovery to `browserApi`; see [sessions.md](sessions.md). The original foundation
contracts and verification record below describe the 2A checkpoint.

## Transport contract

`lib/api/api.server.ts` is marked `server-only`. It validates `API_BASE_URL` on
use, adds an explicitly supplied bearer token, and calls Express directly.
Missing or malformed configuration fails locally without echoing the value.
No environment access or session cookie reading happens in the browser adapter.
`browserApi` accepts a local path and targets `/api` on the frontend origin.
Phase 2B adds the explicit same-origin handlers and cookie lifecycle. Phase 2C
adds the protected workspace proxy and server-side role checks. Do not accept
arbitrary user URLs as adapter paths. Construct search parameters with
`URLSearchParams`.

Both adapters require a Zod response schema and return the validated
`{ success: true, message, data }` envelope. `listSchema(itemSchema)` validates
`data.meta` and `data.result`; totalPages is optional for endpoint compatibility.
Feature schemas must select only display-safe fields before data is hydrated.
The current-user projection selects id, name, email, role and status, excluding
passwords, tokens and unused related objects. It is a DTO, not proof of identity.

Requests use no-store, reject redirects, set a 15-second timeout, and propagate
caller cancellation through the fetch and response body. There is no hidden
transport retry. Successful malformed payloads fail as contract errors; HTML
failures and 5xx diagnostics become generic messages. API errors expose status,
kind, structured issues and optional Retry-After milliseconds, never a raw body.

`normalizeFieldErrors(error, allowedPaths)` removes only a leading `body.` and
maps matching paths to form fields, keeping the first error per field. Unknown
and root issues remain form-level. Pass the form's actual field allowlist before
calling React Hook Form `setError`; do not cast arbitrary server paths to fields.

## Retry ownership

TanStack Query owns read retries: at most two retries after the initial request,
with delays of 500ms then 1s. Only network/timeouts and 502/503/504 without a
Retry-After header qualify. Auth/permission failures, validation/conflicts, 429,
contract errors and cancellations never retry automatically. Retry-After is
preserved for later UI cooldown messaging; a response with it requires manual
recovery after that interval. Mutations have retry disabled. Use mutations for
all writes; never invoke a write in a query function.

## Cache ownership and hydration

The root server layout composes a narrow `QueryProvider` with anonymous identity.
This does not convert its pages into Client Components. Its QueryClient is owned
by that provider instance, never by a module-global variable. Phase 2B/2C will
supply server-verified `{ id, role }` to the authenticated boundary.

- Query keys use `public/resource/filters` or `private/userId/role/resource/filters`.
  Normalize URL filters in feature schemas before constructing keys. Two users
  with the same role must still have different private keys.
- Identity changes key the provider subtree, creating a new cache before the new
  content renders. Old clients cancel reads and clear queries/mutations on unmount.
  Logout/session-switch handlers should hide private content, await
  `useClearSessionCache()`, update identity (null on logout), then navigate.
- Cancellation cannot undo server mutations. Their callbacks must not write into
  a new identity's cache; use the client captured by the old scope and check the
  active session before session-sensitive side effects.
- `getServerQueryClient()` uses React's request-scoped cache. Call it only from
  server render work; outside React rendering create a fresh QueryClient per
  operation. Await prefetch/fetch work before dehydration.
- `dehydrateForIdentity(client, identity)` includes only successful public and
  matching private queries, never mutations or failed queries. Pass its snapshot
  to `ScopedHydrationBoundary` inside the provider with the same verified identity.
  A snapshot for another identity is ignored. Do not use an unscoped hydration
  boundary for private data or reuse snapshots across sessions.
- Every query function must consume its supplied `signal` in the API adapter.
  Thirty-second stale time avoids immediate hydration refetches; inactive caches
  expire after five minutes. Focus/reconnect refetches and persistence are off.
  Feature-specific requirements can narrow these settings without adding polling.

Example for future server pages: get the request QueryClient, fetch using a
private identity key and `serverApi`, dehydrate for that identity, and render a
ScopedHydrationBoundary around the client feature. No fabricated API reads are
added to the synchronous home page just to exercise this infrastructure.

## Configuration and verification

Copy `.env.example` to `.env.local` for Next development and set the actual Express
API root. The checked local backend uses port 13034; change it for your environment.
Only `API_BASE_URL` is needed here, never `NEXT_PUBLIC_API_BASE_URL`.

Run from `client/`:

```sh
npm run test:api
npm run lint
npm run typecheck
npm run build
npm run test:ui
```

For the read-only real-backend smoke check, start the existing backend first and
run in PowerShell:

```powershell
$env:API_BASE_URL = "http://localhost:13034/api/v1"
npm run check:api
```

The script bundles the actual server adapter into ignored `.next/api-check`,
then runs it with Node's react-server export condition. It calls `/users/me` once
without credentials and once with a deliberately invalid token, asserting 401
and normalized issues. It never loads demo credentials or writes database data.

Verified on 2026-11-15: both real 401 cases passed; nine API/cache tests, 22 UI
tests, lint, strict type checking and production build passed. Focused cache
tests cover independent request clients, identity-filtered hydration, in-flight
cancellation, mutation cache clearing and retry bounds. A browser fixture mounts
the real provider to switch Donor → Admin → Recipient → signed out, rejecting
stale donor hydration and retaining no browser storage. Test fixture records are
not product data. Real authenticated demo switching remains the explicit 2E gate.

References: [TanStack SSR](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr),
[cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation),
and [retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries).

Suggested manual commit: `feat: add typed API adapters and query providers`.
