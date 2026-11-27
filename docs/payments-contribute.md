# Transport contribution checkout — 7A

Task 7.6. Routes: `/recipient/requests/[id]/contribute` and `/admin/requests/[id]/contribute`, linked from each request's detail page ("Contribute to transport", hidden for cancelled requests). Payment is optional and independent of request creation and donor acceptance.

## Flow
1. The page (server) loads the request from `/blood-requests/:id/workspace` (owner or admin only) and shows patient, blood group and hospital. A cancelled request shows a notice and no form.
2. The form validates the amount in the browser (BDT, up to two decimals, 10.00–500,000.00) and posts `{ amount, idempotencyKey }` to a same-origin handler:
   - recipient: `POST /api/blood-requests/[id]/contribute` (RECIPIENT only)
   - admin: `POST /api/admin/requests/[id]/contribute` (ADMIN only)
3. The handler checks origin, session, role and account status, a strict body, then re-reads the request (owner/admin and not cancelled) and calls backend `POST /payments/stripe/checkout` with the key as `Idempotency-Key`. The payer is always the session user; no payer, status or provider field can be sent.
4. The response is reduced to `{ paymentId, status, checkoutUrl }`. The checkout address must be `https://checkout.stripe.com/...`; anything else, including lookalike hosts and the backend's own host, is refused with 502. The browser then navigates to Stripe.

## Attempt key and retries
One key is reused for retries of the same amount, so a repeated click or a retry after an unconfirmed response cannot create a second payment (the backend replays the stored attempt). A new key is used when the amount changes, after a rejected attempt (400/422), after the backend reports a failed start (502), or when a replayed attempt is already settled. A 503 means nothing was stored. If the backend gives no usable answer (timeout, network error, unreadable reply) the handler answers 504 and the key is kept. If the attempt is still being prepared (`PENDING` without a URL) the form says so and retries with the same key. Double submits are blocked by a lock and a disabled button. The key lives in the page: reloading starts a new attempt.

## Configuration
No Stripe key is needed in the client. `CHECKOUT_TEST_ORIGIN` lets the automated tests use the fixture gateway (set only in `playwright.session.config.ts`); never set it in development or production.

## After Stripe
Stripe returns to `FRONTEND_URL/payment/success|cancel?payment=<id>` (backend setting; it must match the address the client runs on). Those outcome pages and the payment history are built in 7B; until then the return pages do not exist. Completion is decided by the backend webhook, never by the browser.

## Evidence
`tests/session/payments-contribute.spec.ts` (fixture gateway): link and page, cancelled requests, invalid amounts (no backend calls), one attempt on double click with exact body, failure/unavailable/preparing/unconfirmed paths and key reuse, untrusted gateway addresses, admin flow, handler role/origin/strictness/cancelled checks, closed pages, no horizontal overflow at 360/768/1440, and request pages still usable when payments are down.

## Manual check (real Stripe test mode)
1. Backend running with a test key; client running.
2. As recipient, open an own non-cancelled request, choose "Contribute to transport", enter `150.50` and continue. Expect Stripe's test checkout showing BDT 150.50.
3. Do not need to pay for 7A. Paying with `4242 4242 4242 4242` returns to a page that does not exist yet (7B).
4. Try `9.99` (inline error, no redirect). Repeat step 2 as admin from `/admin/requests/[id]`.

## Not verified here
The automated tests use a fixture gateway. A real Stripe test-mode redirect from this form must be confirmed manually. The backend lets any recipient/admin pay for any non-cancelled request by id; this UI only offers it for requests the user owns (or all, for admins).
