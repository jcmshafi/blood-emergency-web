# Request cancellation and deletion — 4C.3

Owner detail now has Cancel request (hidden once cancelled) and Delete request.
Radix AlertDialog provides focus trapping, Escape dismissal and trigger focus
restoration. Initial focus is on Keep request. Confirming is explicit; opening
or dismissing a dialog sends no mutation. Pending actions cannot be submitted or
dismissed again. No confirmation text input is required, so these actions are
buttons rather than input forms.

Cancellation uses `POST /api/blood-requests/[id]/cancel` with
`{ confirm: "cancel" }`, forwarding only `{ status: "CANCELLED" }` to backend
PATCH. Deletion uses `DELETE /api/blood-requests/[id]` with
`{ confirm: "delete" }`, forwarding backend DELETE (soft deletion).
The existing edit PATCH still rejects status fields.

Both handlers validate trusted Origin, UUID, active recipient role and a strict
confirmation payload, then read current authorized workspace state. Express
rechecks ownership during mutation. Already-cancelled requests return 409.
Only `{ id }` is returned to the browser; private upstream fields are stripped.

Cancellation stops new acceptance and retains the request. Deletion removes it
from active owned/public reads while retaining historical records. Neither action
cancels existing donor assignments; the dialog states this. Backend semantics are
preserved. Assignment actions arrive in 4C.5. A cancellation pre-read prevents
ordinary repeats, but there is no atomic backend version/idempotency check across
tabs; the UI lock only prevents duplicate submission within this interaction.

Successful actions revalidate overview/list/detail/edit/public paths and perform
a fresh document navigation: cancel to detail, delete to My requests. Failures
do not claim success. Definitive rejections stay in the dialog for retry;
uncertain network/server outcomes offer Check My requests and prevent resubmission.
No automatic mutation retry except the existing single session-refresh retry.

## Manual test

Run backend and frontend, sign in as Recipient and prepare a clearly labelled
test request. Do not use a real emergency for this destructive check.

1. Open its owner detail. Choose Cancel request, then Keep request or Escape.
   Expect no network mutation, unchanged status and focus returned to the trigger.
2. Open again and confirm (double-click also sends one action). Expect Cancelled
   on freshly loaded detail and no Cancel request button. My requests retains it.
   Existing assignment statuses must remain unchanged.
3. Choose Delete request. Read the effect, dismiss once, then reopen and confirm.
   Expect navigation to My requests, no matching record in active lists, and
   unavailable/not-found views for the old owner/public detail URLs.
4. With an unrelated recipient, direct action requests must be rejected. A
   blocked/wrong-role session must also be denied. On rejection, the dialog
   remains open without a success claim; on uncertain failure, check current data.
5. Test keyboard focus, Escape, and 360/768/1440px dialog layouts.

## Automated verification

```powershell
$env:NEXT_DIST_DIR='.next-actions-check'
npm run lint
npm run build
npm run test:session -- --grep 'request actions|owner edit|owner detail'
$env:RUN_ACTION_CHECK='true'
npx playwright test --config playwright.public-live.config.ts request-actions.spec.ts
```

The opt-in live test creates one labelled software-test request, cancels it, then
soft-deletes it. It verifies cancellation against the workspace API, absence from
the owned list, and 404 from both owner/public APIs. Audit and soft-deleted records
remain. No existing user request is changed.

Changed client files: API `[id]/route.ts` and `[id]/cancel/route.ts`,
`features/requests/request-actions.server.ts`, `request-actions.tsx`,
`owned-request-detail.tsx`, controlled fixture and action session/live tests,
this document and owner-detail notes.

Verification passed: lint, isolated production build, TypeScript, six controlled
browser tests and one live cancellation/deletion test. Dedicated request
`dd6a5374-0378-4de0-be07-5c756995a201` was created, cancelled and soft-deleted;
the backend confirmed cancellation, both detail APIs returned 404 after deletion,
and the owned list no longer included it. Its historical/audit records remain.

User manual testing and commit: pending. Parent task 4.5 is complete across 4C.1–4C.3.
Suggested client commit: `feat: add owner request cancellation and deletion`.
Next: **4C.4 — Donor matching integration**.
