# Owner request detail — 4C.1

`/recipient/requests/[id]` is a Server Component. It verifies the current recipient
session and reads `GET /blood-requests/:id/workspace` through the existing no-store
server adapter. Ownership is enforced by the backend query. No public endpoint
fallback or browser token storage is used. A Zod projection validates private
request fields and minimal donor assignment data, stripping unexpected fields.

The page shows patient, blood group, priority, status, hospital, coordinates,
contact, notes and dates. Assignments show donor name, blood group, contact,
status, dates and notes, with fallbacks for missing profiles/contact/notes.
Capacity filled reflects accepted units; completed donations are counted from
COMPLETED assignments. Fulfilled capacity is not presented as completed donation.

Owned list cards, overview previews and the create confirmation link to the private page. The page
links back to My requests and to the public view. Metadata is generic and noindex,
nofollow. Loading has an accessible skeleton; the inherited error boundary retries
the same URL. Invalid/missing/deleted/foreign request IDs show the same unavailable
view; 401 uses session recovery and 403 hides private content with a login action.
Wrong roles return to their own workspace. Since 4C.2, Edit request links to the
protected editing form. Since 4C.3, Manage request offers confirmed cancellation
and soft deletion; see request-actions.md. Since 4C.4, Matching donors adds
URL-backed distance filtering; see donor-matching.md. Assignment controls belong
to 4C.5. That checkpoint now adds confirmed completion/cancellation on active
assignment rows; see assignment-actions.md for effects and verification.

## Manual test

Prerequisites: backend running (`npm run dev` in `server`) and frontend running
(`npm run dev` in `client`); at least one owned request. Use Recipient demo login.

1. Open My requests, choose View my request, and compare the page with the
   protected workspace API. Confirm hospital/contact/coordinates/notes and dates.
2. Check a request with assignments and one without: assigned/completed/cancelled
   statuses must match the API; missing contact/profile/notes have clear fallbacks.
   Capacity filled and completed donations must remain separate.
3. Copy the URL. Sign in as an unrelated recipient, open it, and expect Request
   unavailable with no patient/contact/assignment details. Invalid/deleted IDs
   show the same view. Signed-out visits return to login with the deep link saved.
4. Verify Back to My requests and View public details. The public view must not
   include private contact or assignment information. Create confirmation should
   also offer View my request (creating a request is optional for this checkpoint).
5. Check keyboard navigation and 360/768/1440px widths. During an API outage,
   expect a retry action; restore the backend and retry the same detail URL.

## Automated checks

Controlled tests cover owner navigation, private fields, profile/contact fallback,
capacity semantics, three assignment statuses, empty state, field projection,
metadata, viewport overflow, retry, unrelated recipient, malformed ID, forbidden
access, wrong role and signed-out deep-link protection.

```powershell
$env:NEXT_DIST_DIR='.next-owner-check'
npm run lint
npm run build
npm run test:session -- --grep 'owner detail|owned request list|creation wizard|creation boundary'
npx playwright test --config playwright.public-live.config.ts owner-request-detail.spec.ts
```

The live check reads an existing owned request, compares the rendered fields to
the actual protected API, checks three widths and signed-out recovery. It creates,
edits and deletes no domain records. Controlled fixtures supply denial and
assignment edge cases; user manual checks remain separate.

Changed files relative to `client/`: `app/(workspace)/recipient/requests/[id]/`
(page/loading/not-found), `app/(workspace)/recipient/page.tsx`, `features/requests/owned-contracts.ts`,
`features/requests/owned-request-detail.tsx`, `features/requests/request-card.tsx`,
`features/requests/create-request-wizard.tsx`, `tests/fixtures/auth-backend.mjs`,
`tests/session/owner-request-detail.spec.ts`,
`tests/public-live/owner-request-detail.spec.ts`, `docs/request-creation.md` and this document.

Verification passed: lint, isolated production build, TypeScript, five focused
controlled browser tests and one read-only live backend test. No backend code or
domain records were changed in this checkpoint.

User manual testing and commit: pending. Task 4.5 remains open for 4C.2–4C.3.
Suggested client commit: `feat: add owner request detail page`.
Next checkpoint: **4C.2 — Owner request-edit page**.
