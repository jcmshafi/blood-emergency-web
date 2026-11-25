# Donor profile and availability — 5B

Route: `/donor/profile` (Server Component + client `AvailabilityToggle` and `DonorProfileForm`).
The sidebar now links both `/donor/history` (missed in 5A) and `/donor/profile`.

## Contract
- Read: server `GET /users/me`, projected through `donorAccountSchema` (identity + `donorProfile`).
  A donor with no sub-profile yet is shown as available with empty fields (the backend default).
- Write: browser `PATCH /api/donor/profile` (new same-origin handler) -> backend `PATCH /users/donor-profile`.
  The handler checks the trusted origin, requires the session cookie, and accepts only
  `bloodGroup`, `isAvailable`, `phone`, `address`, `latitude`, `longitude` (strict; an empty body is rejected).
  The response is projected so no internal IDs reach the browser.
- `lastDonationDate` is accepted by the backend but deliberately **not** exposed. It is set when an assignment
  is completed; editing it by hand would bypass the 90-day cooldown.
- Limits: latitude -90..90, longitude -180..180 (backend rules); phone <= 40, address <= 300 are client-side
  refinements only. Only changed fields are sent. The API cannot clear blood group or coordinates, so clearing
  those inputs sends nothing.

## Optimistic availability
`AvailabilityToggle` is a `role="switch"`. On click the TanStack Query cache entry (scoped to the signed-in
user and role) is updated immediately and the previous value is snapshotted. Success stores the server value and
calls `router.refresh()` so eligibility on the other donor pages is current. Any failure restores the snapshot:
4xx shows the server reason; network/5xx shows "could not confirm... previous availability is shown". The switch is
disabled while saving, so there are no concurrent toggles.

## Form behaviour
Rejected (4xx) saves keep input and map `body.<field>` errors onto fields. Network/5xx is treated as uncertain:
input kept, saving disabled, "Reload saved profile" link. Duplicate submits are blocked by a ref lock.

## Evidence
`tests/session/donor-profile.spec.ts` (fixture backend): optimistic toggle shown while the request is pending,
persistence after reload, rollback for 403 and 503, prefill, client validation with no request, minimal payload
on a double click, persistence, mapped field error, uncertain save, origin/role/payload protection (lastDonationDate
and role rejected), logged-out redirect, empty profile, no overflow at 360/768/1440, recipient redirect.

## Manual check
1. Log in as the demo donor, open Profile & availability. Fields are prefilled; email is read-only.
2. Toggle availability. It flips at once; reload and it stays. Stop the backend and toggle: the switch returns to
   its previous state with a message. Confirm `GET /users/me` shows the persisted value.
3. Enter latitude 95 -> inline error, no request. Change phone/blood group, save -> "Profile saved."; reload keeps it.
4. Check at 360px: no horizontal scroll, keyboard order switch -> fields -> save.

## Limitations
Not run against the real backend in this session. Unavailable donors are excluded from matching by the backend;
that is not re-verified here.
