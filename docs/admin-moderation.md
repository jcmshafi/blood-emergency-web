# Admin users and audit logs — 6B

Covers tasks 6.3, 6.5 and 6.6. Both routes are Server Components reading the allow-listed endpoints added in 6-BE
(`server/ADMIN_LIST_API.md`); the backend re-checks the ADMIN role and the query on every call.

## `/admin/users`
- **URL state** (only non-default values appear): `searchTerm`, `role`, `status`, `sortBy`
  (`createdAt` default, `updatedAt`, `name`, `email`, `role`, `status`), `sortOrder`, `limit` (10/20/50), `page`.
  Each parameter normalizes on its own, so one bad value (`sortBy=password`, `limit=999`, `page=abc`) never breaks
  the rest. A page past the end redirects to the last page.
- **Filters** are a native GET form (works without JavaScript). The page redirects once to the canonical URL, so empty
  fields and extra spaces never reach the address bar or the API. The API receives an explicit query; empty filters
  are omitted because the API rejects empty values.
- **Table**: user (name, email), role, status badge, joined date, action. Only these fields are parsed; password hashes
  and profile data are dropped by the schema even if the API returned them.
- **Block / unblock** (`user-status-action.tsx`): a confirmation dialog with an optional reason (up to 500
  characters, validated before any request). The same-origin handler `PATCH /api/admin/users/[id]/status` checks the
  origin, session, ADMIN role and a strict body, then calls the backend, which writes the audit entry. The
  signed-in admin sees "Your account" instead of an action because the backend refuses self-blocking.
- **Not optimistic**: a row changes only after the service confirms. On success the same URL is reloaded, so filters and
  paging are kept and the row re-reads (for example a blocked user leaves an "Active" filter). A 4xx shows the
  message with "Refresh list"; a network/5xx is treated as unconfirmed ("Refresh list" only, no resend).

## `/admin/audit-logs`
Read-only: no edit, delete or other mutation control exists, and the page says entries cannot be changed.
- URL state: `action` and `resource` (case-insensitive contains, up to 100 characters), `sortBy` (`createdAt`
  default, `action`, `resource`), `sortOrder`, `limit` (20 default), `page`.
- Columns: time (UTC), action, resource and id, actor, details. Details render only an allow-list from moderation
  entries (status change, target user, reason); any other `details` key is never shown.
- Moderation events appear immediately because the handler revalidates the page and the log is read per request.

## Metrics and permissions available to administrators
| Capability | Source | Notes |
| --- | --- | --- |
| Platform totals, distributions | `GET /admin/dashboard-stats` | Cached up to 30 s server-side; see `admin-overview.md` |
| User list, search, filters | `GET /admin/users` | allow-listed sort, limit 1–100 |
| Block / unblock | `PATCH /admin/users/:id/status` | audited; cannot block self; optional reason |
| Audit trail | `GET /admin/audit-logs` | read-only |
| Not available | – | historical trends, deleting users, editing logs |

## Session denial (6.6)
The backend authenticates the user record on every request, so a block applies to a token that is already issued.
- Server (`tests/moderation-session.test.js`): a donor's existing token reaches donor routes before the block (input
  rejected with 400), is refused with 403 on history, assignment status and acceptance routes immediately after the
  block, and works again after unblocking. The audit entries (`USER_BLOCKED`, `USER_ACTIVATED`, reason, previous and
  new status) are asserted, and non-admins, invalid status, a long reason and self-blocking are rejected.
- Client (`tests/session/admin-users.spec.ts`): after an admin blocks a donor in the UI, the same donor cookie gets 403
  from the donor profile, acceptance and assignment handlers, and the donor workspace shows the access-unavailable
  state; after unblocking the donor can act again.

## Evidence
`tests/session/admin-users.spec.ts` and `admin-audit.spec.ts` against the fixture backend: URL-driven filters, sorting
and paging with exact API queries, canonical URL redirect, invalid-parameter fallback, empty and error states, slow
load, forbidden and wrong-role access, no overflow at 360/768/1440, confirmation dialog validation, denied, field-mapped
and unconfirmed failures, a trimmed reason sent exactly once on a double click, filters kept after a moderation reload,
audit entries for block and unblock, no internal fields rendered, no mutation controls, handler protection.

## Manual check (real backend)
1. As the demo admin open `/admin/users`, search a donor, **Block**, add a reason, confirm. The row shows Blocked.
2. In another browser signed in as that donor, try to change availability or accept a request: it is refused.
3. Open `/admin/audit-logs`: a `USER_BLOCKED` entry shows the status change, target and reason. Filter by action
   `USER_BLOCKED`.
4. **Unblock** the user; the donor can act again and a `USER_ACTIVATED` entry appears.
5. Check 360 px: tables scroll inside their region, dialogs trap focus and close with Escape.

## Limitations
Not run against the real backend or database. A blocked user's open browser tab shows the access-unavailable state on
its next navigation; there is no push notification. The blocked donor's own open page is not live-updated.
