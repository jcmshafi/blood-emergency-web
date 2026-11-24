# Owner request editing — 4C.2

Open `/recipient/requests/[id]/edit` from the owner detail's Edit request link.
The Server Component verifies the recipient session and reads the protected
workspace API with no-store. Only editable values cross into the React Hook
Form/Zod client form; assignment/contact data unrelated to the form is excluded.
Nullable notes become an empty text field. Initial inputs stay disabled until
hydration finishes, so early typing cannot race with initial-value setup.

The form edits patient name, blood group, units, urgency, hospital name/address,
coordinates, contact and notes. Validation matches backend constraints. Only
changed fields are sent; clearing notes sends an empty string. Status,
requesterId, unitsFulfilled and assignment state cannot be sent through this
handler. Cancellation belongs to 4C.3.

`PATCH /api/blood-requests/[id]` checks Origin, UUID, current active recipient,
JSON/body limits and a strict nonempty partial schema. Express remains the
authority for mutation ownership. The response projects to `{ id }` only.
Successful writes revalidate overview/list/detail/edit/public paths; a fresh
document navigation to owner detail discards prefetched client snapshots.
Private reads remain no-store. The backend also invalidates its request and
matching caches. No optimistic success or automatic network/server-error retry.

Field errors retain values and focus the relevant input. A synchronous submit
lock prevents duplicate clicks. Ambiguous network/server outcomes retain values,
disable resubmission and offer Check current request with a fresh document read.
Definitive 4xx errors permit correction/retry. Cancel editing saves nothing.
The backend has no version precondition: concurrent edits to the same field are
last-write-wins; changed-field submission avoids overwriting untouched fields.

The page has generic noindex metadata, a loading skeleton, inherited owner
not-found handling and the existing retry boundary. Unrelated recipients see
Request unavailable; signed-out deep links preserve the edit return URL.

## Manual test

Run `npm run dev` in `server` and `client`. Log in as Recipient and use a labelled
test request that you own. Open My requests → View my request → Edit request.

1. Confirm all values are prefilled, including zero coordinates and blank notes.
   Save unchanged: expect No changes to save and no PATCH.
2. Try units 0/1.5, latitude 91, longitude 181 and contact shorter than six
   characters: expect field errors and no save. Correct them.
3. Change the test patient name/contact or notes. Save once (or double-click):
   expect one PATCH, then owner detail showing saved values. Open My requests,
   reload, and reopen Edit: the changed values must persist. Clear notes to
   verify the empty value is saved. Restore test data when finished.
4. Change a field and choose Cancel editing: expect the unchanged owner detail.
   Sign in as an unrelated recipient and open the copied edit URL: expect
   Request unavailable, with no form. Direct unauthorized PATCH must fail too.
5. Check keyboard focus and 360/768/1440px widths. A rejected field should keep
   entered values. On an uncertain save, use Check current request before retrying.

## Verification

Controlled tests cover validation, no-op saves, changed-only payloads, clearing
notes, field-error preservation, duplicate submission, fresh detail/list reads,
three widths, Origin/schema/role/ownership denial and uncertain-save recovery.

```powershell
$env:NEXT_DIST_DIR='.next-edit-check'
npm run lint
npm run build
npm run test:session -- --grep 'owner edit|owner detail'
```

The opt-in live test requires `EDIT_TEST_REQUEST_ID` for a dedicated owned request
whose patient label starts with `Software verification ` and which has no
assignments. It changes the label, verifies backend/detail/list/edit persistence,
then restores the original label in a finally block. It leaves update audit
records and a changed updatedAt timestamp. It does not create or delete requests.

```powershell
$env:EDIT_TEST_REQUEST_ID='<dedicated verification request UUID>'
npx playwright test --config playwright.public-live.config.ts edit-request.spec.ts
```

Changed files relative to client/: edit page/loading, API `[id]/route.ts`,
edit-contract.ts, edit-request-form.tsx, owned-request-detail.tsx, backend test
fixture, session/public-live edit tests, this document and owner-detail notes.

Verification: lint, production build, four controlled owner edit/detail tests and
one live edit test passed. Live request `323bb814-c45e-42ff-8ca9-f0f1036aaa49`
was edited and its original patient label restored and verified. Update audit
records/timestamps remain. Backend ran with its in-memory cache fallback because
Redis was unavailable; Redis-backed invalidation was not exercised in this run.

User manual testing and commit: pending. Parent 4.5 stays open for 4C.3.
Suggested commit: `feat: add owner request editing`.
Next: **4C.3 — Request deletion and cancellation feature**.
