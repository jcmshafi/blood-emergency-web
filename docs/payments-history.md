# Payment history and verified outcomes — 7B

Tasks 7.7–7.10.

## Routes
| Route | Who | Source of truth |
| --- | --- | --- |
| `/recipient/payments` | Recipient | `GET /payments/mine` (URL: `status`, `sortBy`, `sortOrder`, `limit`, `page`) |
| `/recipient/payments/[id]` | Recipient (own) | `GET /payments/:id` |
| `/payment/success`, `/payment/cancel`, `/payment/failure` `?payment=<record id>` | Signed-in payer or admin | `GET /payments/:id` |

- The three outcome routes render the **backend status**, whatever route or extra query was used. A forged success URL shows Pending, Failed or Cancelled.
- Missing, foreign, donor-viewed and malformed references all show "Payment unavailable".
- Signed-out or expired visitors return to the same payment after login or session recovery.
- Legacy bKash rows are listed and readable; no actions are offered for them on the detail page.
- Payer identity and gateway identifiers are not read by the client schemas.

## Pending payments
- Automatic checks every 5 s, at most 6 (about 30 s), through `GET /api/payments/[id]` (returns status only). A 4xx, including 429, stops them. "Check status now" stays available.
- "Cancel this payment" calls `POST /api/payments/[id]/cancel` (origin-checked). The backend asks Stripe first and completes, rather than cancels, a paid session. Nothing is cancelled just by opening a page.
- A declined card leaves the Stripe session open, so the record stays **Pending** until the payer pays with another card, cancels, or the session expires. Stripe has no failure redirect; `/payment/failure` is for links to a failed or expired record.
- When a final status is confirmed the page does a full reload. An in-place `router.refresh()` was seen (1 of 15 repeated runs) to leave "Pending" on screen after a successful cancel; the cause was not identified. After the change, 120 repeated runs passed.

## Stripe test-mode setup
`server/.env` only (never the client):

| Variable | Value |
| --- | --- |
| `STRIPE_SECRET_KEY` | `sk_test_...` (live keys are refused) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` |
| `STRIPE_CURRENCY` | `bdt` |
| `FRONTEND_URL` | the client's address; must match `APP_ORIGIN` in `client/.env` |

Local webhook forwarding (use your backend port); copy the printed secret and restart the backend:

```
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to localhost:5000/api/v1/payments/stripe/webhook
```

Deployed: add the endpoint `https://<api-host>/api/v1/payments/stripe/webhook` in the Stripe Dashboard (test mode) with the same four events, and set that endpoint's signing secret.

## Migration and rollback
Migrations are described in `server/PAYMENT_STRIPE_CHECKOUT.md` and are additive. Do not run `prisma migrate dev` against the current development database: `migrate status` reports all migrations as unapplied although the schema is present, and it may ask to reset. To roll back, revert the application code and leave the added columns, table and `STRIPE` enum value in place; do not drop them while Stripe rows exist.

## Real test-mode evidence (needed to close 7.10)
Restart `stripe listen` and the backend first. For each, record the payment ID and result.

1. **Webhook-verified success:** contribute, pay `4242 4242 4242 4242`. Before opening any outcome or detail page is ideal; the CLI must show `checkout.session.completed` → `[200]`. Opening those pages also reconciles with Stripe, so the CLI line and the `PAYMENT_COMPLETED` audit entry are the webhook evidence. Check history shows Completed.
2. **Declined:** contribute, use `4000 0000 0000 9995`. Stripe declines. Use Stripe's back arrow: the cancel page shows Pending. Click "Cancel this payment": Cancelled, with "Try again".
3. **Cancelled:** contribute, leave Checkout with the back arrow, cancel. (Automated live evidence below.)

| Check | Result |
| --- | --- |
| Webhook-verified success | **Pending** |
| Declined card | **Pending** |
| Cancelled checkout | Passed (automated, real Stripe test mode): `6bd0d40c-985b-4658-9556-8cca87b85ab4` |

## Automated evidence
- `tests/session/payments-history.spec.ts` (fixture): sidebar navigation, URL filters/paging, legacy rows, ownership, forged/invalid references, roles, login and session-recovery return, delayed confirmation, bounded checks, cancel (outage, double click, paid session), handler auth/origin, no overflow at 360/768/1440.
- `tests/public-live/payments-history.spec.ts` (real backend): all of the demo recipient's records (Stripe and bKash) parse and display; with `LIVE_STRIPE=1`, a real unpaid checkout shows Pending on a forged success URL and becomes Cancelled.
- Payment route patterns reviewed: contribute (recipient), history, detail, success, cancel, failure, plus admin contribute.

## Known issue
In repeated full-suite runs, one test sometimes fails because the page content area stays empty for 5 s after a navigation while the sidebar is shown. Seen on the donor-profile and recipient-profile tests (and once on a 7A admin test whose snapshot was not inspected). The same tests passed repeatedly alone (donor 12/12, recipient 30/30). Cause unknown, and whether it predates 7B is not established. A local dev server was running during those runs.
