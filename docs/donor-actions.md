# Donor acceptance and assignment actions — 5C

Covers tasks 5.4–5.6. Task 5.7 (real-backend phase exit) is not covered; see Limitations.

## Where things are
| Action | UI | Same-origin handler | Backend |
| --- | --- | --- | --- |
| Accept a request | `/requests/[id]`, shown to a signed-in donor while the request is OPEN/MATCHED with capacity left (`features/donations/accept-request.tsx`) | `POST /api/donor/requests/[id]/accept` | `POST /blood-requests/:id/accept` |
| Complete / cancel | Assigned cards on `/donor/history` and `/donor` (`features/donations/donation-actions.tsx`) | `PATCH /api/donor/assignments/[id]` | `PATCH /donations/:id/status` |

Both handlers (`features/donations/actions.server.ts`) check the trusted origin, require a session cookie, confirm the
user is an ACTIVE donor through `GET /users/me`, validate the UUID and accept only a strict body
(`notes` up to 500 characters; for status changes also `status` = COMPLETED or CANCELLED). Responses are reduced to
`{ id, requestId?, status }`; donor and requester contact data returned by the backend never reaches the browser.
After success the handlers revalidate the public request, recipient and donor pages.

## The backend decides
The UI never predicts eligibility. It offers the form when the request has remaining capacity and shows the backend
reason unchanged when it refuses:

| Situation | Backend answer | UI |
| --- | --- | --- |
| Marked unavailable | 400 | message, form stays usable |
| 90-day cooldown | 400 with days remaining | message |
| Incompatible blood group | 400 | message |
| Request fulfilled/cancelled | 409 | message + "Check my donation history" |
| Already accepted | 409 | message + "Check my donation history" |
| No donor profile | 403 | message |
| Network or 5xx | – | "could not confirm whether your acceptance was recorded"; form locked, history link |

A double click sends one request (ref lock plus disabled pending form). Notes are trimmed and omitted when empty.

## Donor state semantics
- **Assigned units** (`request.unitsFulfilled` of `unitsNeeded`) are reserved capacity. They include donors who have
  accepted but not yet donated, so a request can show "1 of 2 units assigned" with zero completed donations.
  Every card says this next to the capacity figure.
- **Completed donations** only increase when an assignment is completed from history. Completion records
  `lastDonationDate`, increments `totalDonations`, sets the donor **unavailable** and starts the 90-day cooldown.
  The history summary (`totalCompleted`, eligibility card) is the source of these numbers.
- **Cancelling** releases the reserved unit (the backend may reopen the request) and does not affect cooldown.
- **Completed and cancelled are final.** Controls render only for ASSIGNED rows, and the backend rejects any further
  change with 400 ("cannot be modified").
- The donor can complete their own assignment; the recipient and administrators can too, so an assignment may already
  be terminal when the donor acts.

## Conflict handling and refresh
- A 4xx (already completed/cancelled elsewhere, forbidden) keeps the dialog open with the backend message and replaces
  Confirm with **Refresh history**. The assignment is never shown as changed on a failed request.
- A network/5xx failure is treated as uncertain: message "could not confirm the result", Confirm is removed, and
  **Refresh history** re-reads the truth before anything is retried.
- On success the page is reloaded at the same URL (filters and page are in the query string). Every server-rendered
  total, eligibility value and capacity figure is then re-read, and the identity-scoped `donor-profile` query cache is
  dropped so the profile switch cannot show a stale availability. `router.refresh()` was tried first and sometimes left
  the changed card on screen, which is why a reload is used (the recipient assignment actions do the same).
- Availability remains the only optimistic mutation (5B). Completion and cancellation are deliberately **not**
  optimistic: they are irreversible and affect cooldown, so the UI waits for the backend and only then updates.

## Evidence
`tests/session/donor-actions.spec.ts` against the fixture backend:
- accept: client validation with no request; unavailable, cooldown, incompatible, closed, duplicate and no-profile
  rejections; mapped notes field error; uncertain 5xx locks the form; success sends one trimmed request, shows the new
  Assigned card with "1 of 2 units assigned"; a second accept is refused; MATCHED request is acceptable, closed is not.
- role gating on the detail page (recipient and signed-out users see no form).
- history: terminal rows have no controls; cancel (with note) and complete update totals, eligibility ("In cooldown",
  "Not currently available") and the overview; the profile page then shows "Not available"; 403, 5xx and a stale
  already-completed conflict show the right message and recover through Refresh history.
- handlers: untrusted origin, malformed id, extra fields, long notes, ASSIGNED as a target status, terminal assignment,
  recipient role and signed-out requests are rejected without reaching the backend.

## Manual check (real backend)
1. As a recipient create a request (e.g. 2 units, O+). Sign out.
2. As a donor with a profile (O+, available, no recent donation) open `/requests/<id>`, add a note, **Accept this
   request**. You should see "You accepted this request." and, under `/donor/history?status=ASSIGNED`, an Assigned card
   showing "1 of 2 units assigned".
3. Accept again from the detail page: the backend refusal appears. Try as a donor marked unavailable, one in cooldown
   and one with an incompatible group to see each message.
4. Complete the assignment from history. Completed increases by 1, the eligibility card shows "In cooldown" with a
   next eligible date 90 days out, and Profile & availability shows Not available.
5. Open the recipient request: the assignment is Completed. The completed and cancelled cards offer no actions.

## Limitations
- Not run against the real backend or database; this change was verified against the fixture backend only.
- The backend lets the recipient and administrators change the same assignment, so concurrent changes surface as the
  conflict message above rather than being prevented.
- `unitsFulfilled` counts assigned units, so a request can read FULFILLED before any donation has actually happened.
  This is existing backend behaviour; the client labels it as assigned capacity.
