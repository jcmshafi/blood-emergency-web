# Public request detail — 3C.1

`/requests/[id]` is a dynamic Server Component reading the existing public
`GET /blood-requests/:id` endpoint through `serverApi` and `publicRequestSchema`.
It displays patient, blood group, requested units, hospital/address, status,
urgency and dates. Unknown fields are stripped; contact details, notes, requester
identity and donor assignments are never passed to the page. No backend change
is required.

The page has its own loading and not-found views and inherits the request route's
error boundary with a full server-read retry. Invalid UUIDs do not reach the API;
unknown/deleted records return the same not-found view. Service failures remain
errors, rather than being presented as missing records.

The next-action island uses the server-verified session: anonymous visitors get
a login link returning here, each authenticated role gets its own workspace,
refreshable sessions get recovery, and blocked accounts get explanatory text.
Matched/closed requests are labelled accordingly. Donation acceptance and private
coordination belong to later workspace checkpoints; this page creates no assignment.

## Verification

- ESLint and isolated production build (`NEXT_DIST_DIR=.next-detail-check`).
- Three focused Playwright detail tests: card navigation, public-field safety,
  360/768/1440px overflow checks, verified donor/recipient/admin actions, blocked
  and refreshable sessions, closed states, malformed/missing IDs, API failure/retry.
- Existing request-listing regression passed. Failure/role cases use the controlled
  test backend; they do not modify real accounts or requests.
- A live read against the running backend and frontend confirmed matching patient
  and hospital data and the anonymous login action for an actual database request.

## Manual test before committing

1. Run the real backend and frontend. Open `/requests` and choose **View request
   details** on a card. Confirm its patient, hospital, blood group, units and status
   match the list/API. Reload the detail URL directly.
2. Logged out, click **Sign in to continue** and check the return path. Repeat
   using the donor, recipient and admin demo logins: each detail page should link
   only to that role's workspace.
3. Open `/requests/not-a-uuid` and a valid UUID absent from the database. Expect
   **Request not found** with a working browse link. A deleted request behaves the
   same because the backend returns 404.
4. Check matched/fulfilled/cancelled requests when available. Expect coordination
   or closed copy; no acceptance action. Check the layout at mobile and desktop widths.
5. Temporarily stop the local backend, reload a real detail URL, then restart it
   and choose **Try again**. The same detail should load successfully.

Changed files relative to `client/`: `app/(public)/requests/[id]/{page,loading,not-found}.tsx`,
`features/requests/request-card.tsx`, `tests/fixtures/auth-backend.mjs`,
`tests/session/request-detail.spec.ts`, and this document.

User manual testing and commit: pending.

Suggested commit: `feat: integrate public request detail page`

Next checkpoint: **3C.2 — Public recovery and metadata audit**.
