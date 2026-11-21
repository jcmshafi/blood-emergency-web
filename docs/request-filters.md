# Request search and URL filters ? checkpoint 3B.2

`/requests` now reads searchTerm, bloodGroup, urgency and status from its URL.
The Server Component and the client form share `features/requests/filters.ts`.
Each malformed, repeated or unknown filter value is ignored independently;
valid filters remain intact. Search trims whitespace and has the backend's
200-character maximum. Only validated values are sent upstream.

The small Client Component uses React Hook Form/Zod, useSearchParams and a
transition for navigation. Search waits 400ms after typing stops. Dropdowns
apply immediately, with Apply filters available for keyboard/manual submission.
Clear filters clears both form and URL. Controls show pending state during
navigation and wait for hydration before accepting input. Back/forward and
bookmarked reloads restore the form from the URL.

This form uses `use no memo`: React Compiler cached RHF registration callbacks
across reset in interaction checks, preventing edits from reaching form state.
The explicit opt-out keeps URL-driven resets and registration in sync.

Filter changes remove page/unknown parameters and read the first ten matching
records, newest first. Sort and pagination controls remain checkpoint 3B.3.
No-match feedback offers a link back to all requests. Request errors still
use the route boundary; retry preserves the current filtered URL.

## Manual test

Start the backend and frontend; open http://localhost:3000/requests.

1. Search for a visible patient, hospital or address. Pause typing and compare
   results with the same searchTerm on GET /api/v1/blood-requests.
2. Select blood group, urgency and status. Confirm URL changes and real results.
   Combine all four filters, reload, and confirm controls and results persist.
3. Use browser Back/Forward and Clear filters. Confirm values/results follow
   the URL, and clearing returns to /requests.
4. Search for a nonexistent name. Expect No matching requests and a way to
   return to all requests. Enter over 200 characters: expect an inline error.
5. Open /requests?bloodGroup=BAD&urgency=URGENT&status=OPEN&status=CANCELLED.
   Expect All blood groups, Urgent and All statuses, without a backend 400.
6. Check 360/768/1440px and operate inputs/selects/buttons using the keyboard.

Focused checks: after a production build, run
`npm run test:session -- --grep "home renders|request listing|request filters|malformed URL"`.
Use the same NEXT_DIST_DIR for build and test when isolating from next dev.

Suggested manual commit: feat: add request search and URL filters

Verification: lint and isolated production build passed. All four focused browser
checks passed, covering bookmarks, automatic filtering, history, invalid input,
empty/error recovery and 360/768/1440px. A combined four-filter query and reload
matched the real backend result; a live Status change updated the URL.
