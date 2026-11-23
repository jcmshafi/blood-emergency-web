# Request creation — 4B.1

`/recipient/requests/new` is a protected Server Component with a React Hook
Form/Zod client wizard. My requests now links to Create blood request.

Steps: patient/blood group/units/urgency; hospital/address/coordinates/contact/
notes; review and explicit Create request. Validation matches backend minimums,
enums and coordinate ranges. Back preserves values in memory. Fields have labels,
associated errors and focus handling; form state is not stored in browser storage.

`POST /api/blood-requests` validates the trusted Origin, JSON type/body size,
active recipient identity and strict payload before forwarding one POST to the
backend. No caller owner ID is accepted. Tokens remain server-side. The handler
strips the backend response to `{ id }`, excluding its requester/account data.
Existing origin/body/error utilities are reused by export from auth handlers.

A synchronous lock and disabled submit controls prevent duplicate clicks. The
API client only retries after a 401/session refresh; it does not retry network or
server failures. Uncertain outcomes disable resubmission and offer Check My
requests. There is no backend idempotency key: this UI does not promise exactly
once processing across separate tabs or an ambiguous network failure.

Successful submission displays confirmation with My requests and public-detail
links. The owner-detail UI arrives in 4C.1, so no nonexistent private detail URL
is exposed. The page has a form loading view and inherits the request error
boundary. Backend field errors return to the relevant step and retain input.

## Manual test

Run the backend and frontend. Use Recipient demo login, open My requests and
choose Create blood request (`/recipient/requests/new`).

1. Continue with blank patient details. Expect validation and focused errors.
   Try units 0 or 1.5; neither should pass. Select a blood group and valid values.
2. Try latitude 91, longitude 181 and a contact shorter than six characters.
   Progress must be blocked. Enter valid hospital details/coordinates/contact.
3. Review, go Back, then return to review. Values must remain. Check all fields
   in review and the public/private-data explanation.
4. Submit one clearly labelled test request. Double-click must result in one
   POST and one new record. Expect Request created, working My requests/public
   detail links, and refreshed owner counts. Do not use real patient information
   for verification.
5. Check 360/768/1440px widths, keyboard controls and console errors. For a failed
   or uncertain response, inspect My requests before starting a new submission.

The opt-in live test creates a labelled verification record and leaves it for
manual review. After building with `NEXT_DIST_DIR=.next-create-check`, run:

```powershell
$env:RUN_CREATE_CHECK='true'
npx playwright test --config playwright.public-live.config.ts create-request.spec.ts
```

Without that flag the write test is skipped. Controlled tests run with
`npm run test:session -- --grep 'creation wizard|creation boundary'` and exercise
validation, back navigation, field errors, duplicate-click guard, payload/origin/
role rejection, uncertain-result handling and response projection.

Recorded live verification: request `323bb814-c45e-42ff-8ca9-f0f1036aaa49` was
created with a unique Software verification patient label, test contact details
and notes explicitly identifying it as a software test rather than an emergency.
The test observed one browser POST, a 201 response containing only the ID, exactly
one matching owned record and successful navigation to My requests. The record
is retained for manual review; no existing records were modified or deleted.

Changed files relative to `client/`: new request page/loading and API route;
creation contract/wizard; list creation link; exported auth handler utilities;
fixture/helper and session/live tests; this document.

Automated verification passed: lint, TypeScript, isolated production build, two
focused browser tests and the opt-in live creation test described above.

User manual testing and commit: pending.
Suggested commit: `feat: add validated blood request creation wizard`.
Next: 4C.1 — Owner request-detail page.
