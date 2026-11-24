# Recipient profile (4D.1)

Route: `/recipient/profile` (server component page + client `ProfileForm`).

## Contract
- Read: server `GET /users/me`, projected through `profileSchema` (identity + `phone`, `address`; password and donor profile are dropped).
- Write: browser `PATCH /api/users/me` (existing same-origin handler) -> backend `PATCH /users/me`. Only `name`, `phone`, `address` are accepted; role/email/status cannot be sent.
- Rules match `server/src/app/module/user/user.validation.ts`: `name` min 2 characters; `phone`/`address` free text. Name is trimmed before sending.
- Only changed fields are sent; no changes -> "No changes to save." with no request.

## Behaviour
- Rejected (4xx) saves keep all typed input, map `body.<field>` errors to fields, focus the first invalid field.
- Network/5xx results are treated as uncertain: input is kept, saving is disabled, and a "Reload saved profile" link re-reads the server value.
- Success resets the form baseline, shows "Profile saved." and calls `router.refresh()` so the workspace shell shows the new name.
- Duplicate submits are blocked by a ref lock plus the pending state.

## Evidence
- `tests/session/recipient-profile.spec.ts` (fixture backend): prefill, client validation, single PATCH on double click, minimal payload, persistence after reload, rejected/uncertain saves, origin check, role redirect, login redirect with returnTo, no horizontal scroll at 360/768/1440.
- `tests/public-live/recipient-profile.spec.ts` (real backend, demo recipient): changes phone, reloads, verifies persistence, restores the original value. Run with the backend on port 13034:
  `npx playwright test --config playwright.public-live.config.ts recipient-profile`

## Manual checklist
1. Log in as the demo recipient, open Profile (sidebar). Email shown read-only; fields prefilled.
2. Change the name to one character and save -> inline error, input kept.
3. Change phone/address and save -> "Profile saved."; reload -> values persist; header name updates if the name changed.
4. Stop the backend, save a change -> uncertain message, input kept, button disabled; "Reload saved profile" recovers.
5. Check at 360px width: no horizontal scroll, keyboard tab order name -> phone -> address -> save.

## Limitations
- Phone/address have no format or length rules because the backend has none; clearing a field stores an empty string.
- The live test was not run in this session because the backend (port 13034) was not running.
