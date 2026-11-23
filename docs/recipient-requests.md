# Recipient request list — 4A.2

`/recipient/requests` is an authenticated Server Component reading only
`/blood-requests/mine`. The backend derives ownership from the verified session.
The frontend never sends an owner ID. Unknown query keys are discarded by shared
parsing; direct backend identity tampering is independently rejected.

Search, blood group, urgency, status, sort and page size reuse the RHF/Zod controls.
Controls and pagination accept an allowlisted base path, keeping owned navigation
under `/recipient/requests` while preserving existing public-list behavior. Filter
changes reset page one; refresh/history restore URL state. Out-of-range pages
redirect to the last available page without losing valid filters.

Global summary cards come from `summary`; the result count comes from filtered
`meta.total`. They do not change meaning across pages. Request cards omit donor
sign-in actions and link to the existing public detail. Private workspace UI,
create/edit and assignment actions remain later checkpoints.

The sidebar and overview now link to My requests. This page has noindex metadata,
an accessible loading view, separate empty/no-match messages, URL-preserving
server-read retry, and role/session checks before owned fetching. Data and tokens
stay on the server; no shared client cache stores owned results.

## Manual test

Run backend/frontend normally and use Recipient demo login.

1. Open `http://localhost:3000/recipient/requests?limit=5`. Compare cards and total
   with authenticated `/api/v1/blood-requests/mine?limit=5`. Summary should cover
   all your non-deleted requests, not just the five rows.
2. Go to page two, then change Status to OPEN and sort ascending by Units needed.
   Expect page one, matching rows and an unchanged global summary. Reload, open
   public details, and return using Back: controls should restore correctly.
3. Try a nonexistent search, then View all my requests. Try page=999: expect the
   last available page. Add requesterId to the frontend URL: it must never alter
   the current owner's scope or be forwarded as an API parameter.
4. Switch to a different recipient account. Only its requests/counts may appear;
   an empty account should show zeros and No requests yet.
5. Stop only the local backend, reload a filtered URL, restart it and retry.
   Filters/sort/page must be retained. Check 360/768/1440px layouts and keyboard
   access. Existing public listing controls should still work at `/requests`.

Controlled tests cover pagination/filter resets, history/reload, summary
independence, retry URL preservation, invalid-page recovery, owner-key stripping,
empty second-account isolation and responsive overflow. The live test compares
filtered/sorted records and global counts with the real authenticated API.

Verification passed: lint, TypeScript, isolated production build
(`NEXT_DIST_DIR=.next-owned-list-check`), five focused browser tests including
public filter/pagination regressions, and the live owned-list API comparison.
Expected 503 logs came from deliberate failure cases. No real records changed.

Changed files relative to `client/`: new recipient requests page/loading/error;
recipient overview link; workspace-shell navigation; shared request filters,
pagination, URL helper and card; fixture and session/live tests; this document.

Suggested commit: `feat: add recipient own request list`.
User manual testing and commit: pending. Next checkpoint: **4B.1 — Request
creation wizard and create API integration**. Task 4.3 covers both this page and
the recipient overview.
