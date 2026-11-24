# Owner assignment actions — 4C.5

Owner detail displays Complete donation and Cancel assignment only on ASSIGNED
rows. Terminal COMPLETED/CANCELLED rows have no repeat controls. Radix confirmation
dialogs start focus on Keep assignment, restore focus on dismissal and disable
closure/submission while a write is pending. Optional notes use React Hook Form
and Zod (maximum 500 characters); blank notes retain the backend's existing notes.

`PATCH /api/blood-requests/[id]/assignments/[assignmentId]` checks trusted Origin,
UUIDs, active recipient identity and a strict status/notes payload. It reads the
authorized workspace, verifies the assignment belongs to that request and is
ASSIGNED, then forwards PATCH `/donations/:id/status`. Express rechecks requester
ownership and terminal state. Only assignment ID/status returns to the browser.

Completion records the completed date, increments donor donation count, sets the
donor unavailable and begins a 90-day cooldown. Cancellation decrements filled
capacity and sets request OPEN or MATCHED. The existing backend may therefore
reopen a cancelled request; confirmation explicitly explains that effect. The UI
shows backend-confirmed state rather than predicting request capacity/status.

Successful actions invalidate affected request/list/public/donor paths and reload
the current detail URL, preserving matching distance. Failed field validation
retains notes and focuses the error. Definitive rejection displays the backend
message without success; uncertain failures disable resubmission and offer Reload
request. A synchronous lock prevents duplicate clicks in this interaction. The
backend does not implement an atomic status precondition/idempotency key across
simultaneous requests; this frontend lock does not promise cross-tab exactly-once
processing. No backend concurrency semantics were changed in this checkpoint.

## Manual test

Start backend/frontend, sign in as Recipient and use dedicated test requests with
active donor assignments. Completion changes donor history/cooldown permanently;
use software-test donors, not a real donor, for verification.

1. Open owner detail. Verify only active assignment rows show both actions.
   Open a dialog, use Escape/Keep assignment and confirm no mutation occurred.
2. Enter 501 note characters: confirmation must show a field error. Correct it,
   confirm completion once, and expect refreshed COMPLETED status, completion date,
   retained notes and no action buttons. Donor history/cooldown should match the API.
3. On another active test assignment, confirm cancellation. Expect CANCELLED,
   reduced capacity and backend OPEN/MATCHED request state. No terminal actions.
4. Double-click confirmation: one browser mutation. Backend rejection must retain
   the dialog/input and not show success. For an uncertain result, reload first.
5. Attempt an unrelated request/assignment or terminal assignment via the API:
   expect denial. Test keyboard focus and 360/768/1440px dialogs. Matching distance
   in the current URL should remain after successful updates.

## Automated verification

```powershell
$env:NEXT_DIST_DIR='.next-assignment-check'
npm run lint
npm run build
npm run test:session -- --grep 'assignment completion|assignment cancellation|request actions|owner detail'
$env:RUN_ASSIGNMENT_CHECK='true'
npx playwright test --config playwright.public-live.config.ts assignment-actions.spec.ts
```

The opt-in live test creates one dedicated software-test donor and two labelled
requests under the demo recipient. It accepts/cancels one assignment, then accepts/
completes another and verifies donor history/cooldown. These records remain for
manual review; no existing donor's history or cooldown is modified. No emails or
tokens are logged; the dedicated donor email uses example.test.

Changed client files: nested assignment API route, assignment-contract.ts,
assignment-actions.tsx, owned-request-detail.tsx, controlled fixture and assignment
session/live tests, this document and owner-detail notes.

Verification passed: lint, production build, TypeScript, six controlled browser
tests and one live lifecycle test. Live request
`cca3d9ee-2bb3-4dc7-be69-4b756c8e978a` has a cancelled assignment and reopened
capacity; `b4e1f78c-9576-420b-978a-d94d5de1ebb9` has a completed assignment.
The dedicated donor has one completion, one cancellation and an active cooldown;
existing donor accounts were untouched. Records remain for review. The backend
used its in-memory fallback because Redis was unavailable.

User manual testing and commit: pending. Parent task 4.6 is complete across 4C.4–4C.5.
Suggested commit: `feat: add owner assignment actions`.
Next: **4C.6 — Recipient workflow integration evidence**.
