# Phase 2B: session lifecycle

## Explicit handlers

The frontend exposes POST `/api/auth/login`, `/api/auth/register`,
`/api/auth/refresh`, `/api/auth/logout`, and GET/PATCH `/api/users/me`.
There is no catch-all proxy. Other methods receive 405. Google login, password
reset, role guards and login forms are not introduced by this checkpoint.

Set `API_BASE_URL` to the Express `/api/v1` root and `APP_ORIGIN` to the exact
frontend origin, without a trailing slash. In deployment, use HTTPS. Mutation
requests require that exact Origin and reject cross-site Fetch Metadata. Host
and forwarded headers cannot override the trusted origin. A missing configuration
fails closed. Login/register/profile bodies require JSON, are capped at 16 KiB,
and are parsed through allowlisted Zod fields. Registration accepts only DONOR
or RECIPIENT. Coordinate bounds follow the approved frontend validation design.

Backend tokens stay in server-only processing. Login/register return only the
identity DTO; refresh verifies the new access token against `/users/me` before
returning that same safe DTO. Upstream cookies and arbitrary headers are not
forwarded. Cookies are host-only, HTTP-only, SameSite=Lax, Path=/, Secure in
production, with 24-hour access and seven-day refresh lifetimes matching the
backend controller. Actual validity is always decided by Express, not those
cookie durations or decoded browser claims. Responses use Cache-Control: no-store.

Refresh uses only the HTTP-only refresh cookie; a token supplied in a browser
body is ignored. Failed refresh clears both session cookies and the recovery
marker. An untrusted origin cannot trigger cookie clearing. Logout clears local
cookies even if the backend logout endpoint fails. The existing backend logout
does not revoke already issued JWTs; this frontend does not claim revocation.

## Browser recovery and logout

`browserApi` retries a protected request once after a 401. Concurrent failures
share one refresh promise; a version counter prevents late 401s from initiating
another refresh after the first succeeds. Failed refresh is retained until the
document leaves, preventing staggered failures from retrying it repeatedly.
Authentication endpoints themselves never enter this retry flow. An aborted
consumer does not retry or cancel the shared refresh for other consumers.

Refresh failure or a second 401 ends the session. The Query provider hides its
children and clears cached queries/mutations on the session-ended event. The
client calls logout and uses a full navigation to the login URL. Logout waits
for an in-flight refresh before clearing cookies so its response cannot restore
the logged-out session. After logout begins, protected requests cannot replay.
If the browser cannot reach the frontend at all, it can clear visible/cache state
but cannot itself delete HTTP-only cookies; the next reachable logout handles
that. Session promises contain no credentials and are not persisted.

Use `logoutSession()` for logout controls in subsequent phases. Before a deliberate
account switch, clear private Query state using the Phase 2A hook, call the
login/register adapter, and navigate to a new server-verified identity boundary.
Login/register calls wait for an already running refresh. They must not race
each other: their forms will disable duplicate submission in Phase 2D.

## Server rendering integration

`getServerSession()` reads cookies, fetches `/users/me` without shared caching,
and returns one of authenticated/user, refresh, or expired. It never writes
cookies during Server Component rendering. A 403 is terminal, while a 401 with
a refresh cookie can recover. Network/service errors propagate to normal error
boundaries instead of silently signing the user out.

Phase 2C role layouts render `SessionRecovery` for nonauthenticated state
instead of private children. Pass the canonical local destination and set
`expired` when the state is expired. The island makes one POST refresh and one
full navigation. A recovery refresh sets a 30-second HTTP-only `sessionRecovery`
marker. If the next server render still rejects access, the marker forces login
instead of another refresh loop. A successful render can use the verified user
regardless of the marker. Login/register remove it.

`safeReturnUrl` accepts only local public/workspace/payment paths, preserves
their query strings and excludes authentication/API paths, external origins,
encoded path tricks and control characters. This is redirect safety, not role
authorization. Server-side role guards enforce the verified role at each
protected workspace boundary.

The demo-login handler is `/api/auth/demo` on the Next.js frontend; it is not
an Express endpoint. It reads `DEMO_ADMIN_EMAIL`/`DEMO_ADMIN_PASSWORD`,
`DEMO_DONOR_EMAIL`/`DEMO_DONOR_PASSWORD`, and
`DEMO_RECIPIENT_EMAIL`/`DEMO_RECIPIENT_PASSWORD` on the server, then calls the
existing Express `POST /api/v1/auth/login`. When an override is unset, local
development uses the three seeded credentials documented by the backend. Set
overrides in the frontend server environment when the actual demo database
uses different credentials. These values never enter browser code.

To check all three buttons against the running development backend, start the
Express API and frontend with matching `API_BASE_URL` and `APP_ORIGIN`, then
run `DEMO_CHECK_ORIGIN=http://localhost:3000 npm run check:demo-logins` (in
PowerShell, set `$env:DEMO_CHECK_ORIGIN` first). The script posts each role to
the frontend handler, verifies the safe response role and HTTP-only session
cookies, then requests that role's protected workspace with those cookies. It
never prints credentials or tokens. It checks the live configured accounts; it
does not provision or reset them. Seed definitions alone do not
prove that an existing database still has those passwords.

The recovery island and server resolver are mounted in protected role layouts.
The `/login` and `/register` screens use React Hook Form and Zod, submit only
through the same-origin handlers, normalize backend field errors, and redirect
to a safe local destination or the verified user's role overview. Registration
allows only DONOR and RECIPIENT; administrator accounts are provisioned
separately. The one-click demo actions arrive in Phase 2E.

## Verification

Run lint, typecheck and build, then `npm run test:api`, `npm run test:ui`, and
`npm run test:session`. The auth-page tests in the session suite use a
test-only upstream to exercise successful donor/recipient registration,
duplicate email, invalid credentials, safe redirects, and admin-registration
rejection. Session tests start that upstream on port 13035
and the actual production Next server on 3101. They exercise cookie flags,
safe response projection, origin rejection before forwarding, payload limits,
field filtering, failed refresh and upstream logout outage. The server resolver
is bundled with a test cookie context and calls that HTTP upstream for its states.
Browser fixtures exercise shared refresh, terminal expiry, repeated 401s,
server-recovery navigation and logout/refresh ordering. Fixtures are never app routes.

For real-backend verification, start Express and Next with matching API_BASE_URL
and APP_ORIGIN. Set SESSION_TEST_ORIGIN, DEMO_EMAIL and DEMO_PASSWORD in the shell,
then run `npm run check:session`. This logs in the designated existing demo user,
checks safe profile responses, deliberately replaces the access token in its
isolated test cookie jar, refreshes, and tests invalid-refresh cleanup/logout.
It does not register users, edit profiles or print credentials. It is an HTTP
integration check, not yet a full login-page walkthrough.

Reference: [Next cookies API](https://nextjs.org/docs/app/api-reference/functions/cookies).

Suggested commit: `feat: add secure session handlers and refresh recovery`.
