# Phase 2C: role access and workspace overview

## Trust boundaries

Next.js 16 uses `proxy.ts`. Its matcher covers `/admin`, `/donor`, and
`/recipient` route trees. Proxy checks only whether either HTTP-only session
cookie is present: no access cookie sends the visitor to the login return path,
or to `/session/recovery` when a refresh cookie remains. A present access cookie
continues to the route even if stale; the server then checks it with Express.
No client-supplied or decoded JWT role is trusted.

Each role layout calls the server-only workspace access layer before rendering
its children. That calls `/users/me` with the access cookie through the typed
no-store server adapter; Express checks current account, status and role in the
database. The identity schema projects only id/name/email/role/status. `React.cache`
deduplicates that request within one render; it is not a shared session cache.
If the verified user is in another workspace, the server redirects them to
their own overview before the requested children render. Blocked accounts see
an access message; expired sessions use the bounded recovery flow from Phase 2B.
Service outages go to the existing route error boundary and do not render stale
private records.

The three role layouts explicitly opt into dynamic rendering. Their nested Query
provider is keyed to the server-verified user id and role. Private cache identity
therefore matches the current backend identity. On account switch/logout the
provider remounts or clears. The overview displays only that current user's
validated identity and status; it contains no statistics or fabricated records.

Proxy and layouts are navigation/render boundaries. Every future private page,
Server Action, and Route Handler must still verify access close to its data call.
Backend Express route authorization remains authoritative for reads and writes.
The currently implemented workspace actions are read-only profile rendering.
Admin/DONOR/RECIPIENT workflows and pages are introduced in later phases; only
the working Overview is enabled in each role menu.

## Route and navigation behavior

`/admin`, `/donor`, and `/recipient` each show a verified account overview with
the correct role-specific heading and only that role's Overview navigation.
An unauthenticated request preserves a safe local return target. A refresh cookie
without an access cookie opens the recovery island; recovery succeeds once or
returns the visitor to login. An account whose role does not match the requested
workspace is redirected to its own overview. A blocked account receives an
accessible explanatory message before any private page content.

The `/login` destination is added in Phase 2D. The proxy and session errors may
redirect there now, but that page is not part of the Phase 2C route inventory.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm run build`,
`npm run test:session`, `npm run test:api`, and `npm run test:ui` from `client/`.
The session suite runs the production Next server and a test-only upstream. It
checks missing/refresh-only cookie redirects; all three workspace identities;
cross-role redirects before private content; blocked-account messaging; and the
role-specific heading/navigation on each overview. Tests assert the serialized
page omits password and related private profile fields. The suite also verifies
the actual SessionRecovery route can be reached through Proxy.

Next.js conventions follow [Proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
and its [authentication guide](https://nextjs.org/docs/app/guides/authentication),
which recommends optimistic Proxy checks plus server-side data access checks.

Suggested manual commit: `feat: add role guards and role-based sidebar`.
