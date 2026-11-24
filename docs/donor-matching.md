# Donor matching — 4C.4

Owner request detail includes a Matching donors section with a maximum distance
in kilometres. Empty means unrestricted; any entered value must be positive and
finite. React Hook Form/Zod validates the input. Applied values live in
`maxDistanceKm` in the URL; navigation/reload/back/forward remount the form with
the URL value. Invalid or repeated URL values show a correction message and do
not fetch unrestricted results. Clear distance returns to the plain detail URL.

The owner page verifies current recipient/session/ownership before rendering the
matching Server Component. It reads `GET /blood-requests/:id/matching-donors`
directly through the no-store server adapter. Tokens remain server-side, and no
browser proxy or shared client cache is introduced. The backend rechecks ownership
before its cache lookup; that existing cache has a 60-second TTL.

The frontend DTO projects only donor identity/name, phone, blood group, distance
and donation count plus compatible groups/result count. Email, exact coordinates,
address and unrelated profile data are not serialized into the matching UI.
Results preserve backend order (closest first, unknown distances last). Zero
distance displays as 0 km; unknown distance is explicit. The backend excludes
unknown-distance donors when a maximum distance is applied.

Matching does not assign/reserve donors or certify eligibility. Closed/non-open
requests display their status context; actual acceptance remains governed by the
backend. Assignment actions belong to 4C.5.

Suspense supplies a section loading skeleton. Matching outages keep the request
details visible and offer a full reload preserving the filter. 401 uses session
recovery; 403/404 hides matches with an access message; 429 asks the user to wait.
No automatic polling or retries are added. No matching data appears publicly.

## Manual test

Run backend/frontend, sign in as Recipient and open an owned request.

1. Review Matching donors against its protected backend response. Confirm count,
   ordering, compatible groups, phone fallbacks and distances (including zero).
2. Enter 0 or a negative distance: expect validation without navigation. Apply
   a positive distance such as 10: expect `?maxDistanceKm=10` and filtered results.
3. Reload, change the distance, then use Back/Forward: value/results must follow
   the URL. Clear distance restores all distances. Invalid/repeated URL values
   must show correction guidance. Empty results must be clearly explained.
4. Open the detail URL as another recipient: expect Request unavailable and no
   donor information. Public request detail must not show matching contacts.
5. Check keyboard controls and 360/768/1440 widths. On a matching-only failure,
   request details remain visible; Retry donor matching preserves the filter.

## Verification commands

```powershell
$env:NEXT_DIST_DIR='.next-matching-check'
npm run lint
npm run build
npm run test:session -- --grep 'matching distance|matching handles|owner detail|request actions'
npx playwright test --config playwright.public-live.config.ts donor-matching.spec.ts
```

Controlled tests cover URL/history/reload, positive validation, zero/unknown
distance, privacy projection, empty/error/denied states and account isolation.
The read-only live test compares unfiltered and 10 km results against actual API
data. It does not create or modify donors, requests or assignments.

Changed files relative to client/: owner detail page/view; matching-contract.ts,
matching-filter.tsx, donor-matches.tsx; backend fixture and matching session/live
tests; owner-detail live test scope adjustment; this document and owner-detail notes.

Verification passed: lint, isolated production build, TypeScript, six controlled
browser tests and one read-only live API comparison. Live data returned two donors
without a distance limit and one within 10 km; both rendered lists/counts matched
the API. No domain records changed. The backend used its in-memory fallback because
Redis was unavailable; Redis-backed caching was not exercised in this live run.

User manual testing and commit: pending. Parent 4.6 remains open for 4C.5.
Suggested commit: `feat: integrate authorized donor matching`.
Next: **4C.5 — Owner assignment completion and cancellation**.
