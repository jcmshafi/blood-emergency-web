# Recipient workflow integration evidence — 4C.6

This checkpoint verifies the implemented recipient request workflow as one
connected journey. It does not complete Phase 4: recipient profile (4D.1) and
the phase exit checks still remain.

## Repeatable live workflow

The opt-in Playwright test creates a dedicated donor and unrelated recipient,
then uses the demo recipient to create a labelled software-test request through
the three-step wizard. It edits patient name and units, applies 1 km matching,
finds the dedicated compatible donor and checks ownership denial after warming
matching results. The donor accepts through the actual backend API (donor UI is
a later phase); the owner completes through the UI. It verifies persisted state,
donor cooldown, terminal-action suppression and refreshed My requests.

No pre-existing donor's history/cooldown or request is changed. Dedicated users,
the request, assignment and audit records remain for review. Test addresses use
example.test; generated passwords and tokens stay in memory and are not logged.
The test is skipped unless RUN_RECIPIENT_LIFECYCLE is explicitly enabled.

```powershell
# In client/, with the backend running at localhost:13034:
$env:NEXT_DIST_DIR='.next-assignment-check'
npm run lint
npm run build
npm run test:session -- --grep 'creation wizard|creation boundary|owner edit|owner detail|matching distance|matching handles|request actions|assignment completion|assignment cancellation|owned request list'
$env:RUN_RECIPIENT_LIFECYCLE='true'
npx playwright test --config playwright.public-live.config.ts recipient-lifecycle.spec.ts
```

The controlled suite supplies repeatable validation, API failures, uncertain
mutations, cross-account denial, responsive checks and confirmation-focus tests.
The live test supplies real database integration evidence; controlled responses
are not used by the product or live workflow.

## Contracts and capacity semantics

| Workflow | Frontend integration | Backend source of truth |
| --- | --- | --- |
| Own list | Server Component, URL filters/sort/page | GET blood-requests/mine with authenticated scope and global summary |
| Owner detail | Server Component, private DTO, no-store | GET blood-requests/:id/workspace |
| Create | POST /api/blood-requests; reviewed RHF/Zod wizard | POST blood-requests |
| Edit | PATCH /api/blood-requests/:id; changed fields only | PATCH blood-requests/:id |
| Match | Server Component with maxDistanceKm URL filter | GET blood-requests/:id/matching-donors, authorization before cache |
| Assignment action | PATCH /api/blood-requests/:id/assignments/:assignmentId | PATCH donations/:id/status |
| Cancel/delete request | Dedicated confirmed action handlers | PATCH status CANCELLED / DELETE soft-delete |

Acceptance increments unitsFulfilled. Therefore a one-unit request becomes
FULFILLED while its assignment is still ASSIGNED and Completed donations is zero.
Only completing the assignment increments the completed donation count and starts
the donor's cooldown. Assignment cancellation reduces capacity and sets OPEN or
MATCHED; it can reopen a cancelled request under current backend behavior.
Request cancellation/deletion does not itself cancel assignments.

Private reads are no-store and verified against current identity. Frontend
mutations validate origin, role, UUIDs and strict payloads; backend services remain
authoritative for ownership. The assignment route also verifies membership in the
owned request. Mutations wait for confirmation, invalidate affected views and
reload fresh state. Unknown outcomes require checking current data before retry.

The backend does not provide atomic version/idempotency preconditions for
simultaneous assignment updates. UI submit locks prevent duplicate clicks in a
single interaction, not races across tabs. Redis cache behavior must be tested
separately when Redis is available; the backend can use its in-memory fallback.

## Manual verification

1. Start backend/frontend, log in as Recipient and create a clearly labelled test
   request. Verify wizard validation/back navigation/review and exactly one create.
2. Open View my request, edit a field, save, reload and check My requests.
3. Apply matching distance, reload and navigate Back/Forward. Check actual donors
   and empty results. Another recipient must not access this request's private
   detail/matches or mutate its request/assignments.
4. With a prepared test donor, accept via the current backend/Postman flow. Check
   filled capacity independently of completion. Complete through owner detail;
   verify assignment state, donor history/cooldown and hidden terminal controls.
5. Use a different prepared assignment to check cancellation and reduced capacity.
   Test only dedicated software records, since completion changes donor eligibility.

Changed client files: `tests/public-live/recipient-lifecycle.spec.ts` and this
evidence document (plus any verification-discovered fixes listed below).
## Recorded result

Lint, production build, TypeScript, all 13 focused recipient browser regressions
and the live lifecycle test passed. The successful live request is
`3f39db60-9095-4211-a126-a4e5f92f5d81`. Its name/units edit persisted, the dedicated
donor appeared within 1 km, unrelated-recipient detail/matching/edit/assignment
attempts were rejected, and completion updated history/cooldown and suppressed
terminal actions. The owned list showed the edited request afterward.

The first live attempt created its dedicated accounts/request before a test-only
navigation timing failure. Those labelled fixtures remain too; the test was fixed
to await the detail URL before extracting its ID. No product-code fix was needed.
The backend used its in-memory cache fallback; Redis-backed behavior was not
verified in this run. Existing cross-tab atomicity limitations remain as documented.

User manual testing and commit: pending.
Suggested commit: `test: cover recipient request lifecycle`.
Next: **4D.1 — Recipient profile page and update integration**.
