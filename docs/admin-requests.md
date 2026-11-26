# Admin request management and phase 6 exit — 6C

Covers tasks 6.4 and 6.7. Routes: `/admin/requests` (list), `/admin/requests/new`, `/admin/requests/[id]` (detail),
`/admin/requests/[id]/edit`.

## One set of components, two workspaces
The create wizard, edit form, detail view, request card and cancel/delete dialog are the same components the recipient
workspace uses. A `RequestContext` (`features/requests/context.ts`) tells them where to send mutations and where to
link; it carries no authority.

| | Recipient context | Admin context |
| --- | --- | --- |
| Pages | `/recipient/requests/...` | `/admin/requests/...` |
| Same-origin API | `/api/blood-requests` (POST), `/api/blood-requests/[id]` (PATCH, DELETE), `/cancel` | `/api/admin/requests`, `/api/admin/requests/[id]`, `/cancel` |
| Handler role | RECIPIENT only | ADMIN only |
| Assignment complete/cancel | shown | **hidden** (owner action, recipient handler only) |
| List source | `GET /blood-requests/mine` (own, with summary) | `GET /blood-requests` (all non-deleted, public projection) |

`features/requests/request-actions.server.ts` holds one implementation of create, edit, cancel and delete with a `scope`
argument (`recipient` or `admin`). The scope selects the single allowed role and the pages to revalidate, so each route
stays closed to the other role (an admin gets 403 from `/api/blood-requests`, a recipient gets 403 from
`/api/admin/requests`). Every handler checks origin, session, role and a strict body (`createRequestSchema`,
`editRequestPatchSchema`, `{ confirm }`); the backend then authorizes again (owner or administrator) and writes its own
audit entries.

## Behaviour
- **List**: URL-backed search, blood group, urgency, status, sort, page size and page (same controls as the public list)
  with "Manage request" links. Invalid parameters fall back individually; out-of-range pages redirect.
- **Create**: the three-step wizard; the request is owned by the administrator account. An unconfirmed result sends the
  admin to "Blood requests" (the admin list), never the recipient workspace.
- **Detail**: full workspace view (contact, coordinates, notes, assignments). Donor email is never rendered.
- **Edit**: only changed fields are sent; field errors map onto fields; unconfirmed saves lock the form.
- **Cancel / delete**: confirmation dialogs with admin wording; the page reloads on success so lists and detail are
  re-read (a deleted request then shows "Request unavailable" and disappears from the list).
- **Not included**: matching donors and assignment completion/cancellation. Those stay with the request owner, because the
  existing handlers and copy are recipient-specific; the admin detail says nothing about them.

## Phase 6 exit (6.7)
Verified in `tests/session/admin-phase-exit.spec.ts` against the fixture backend:
- all four admin routes (Overview, Users, Blood requests, Audit logs) open from the sidebar with `aria-current`, correct
  headings, and no horizontal overflow at 360/768/1440;
- every confirmation dialog (block user, cancel request, delete request) opens with Enter, keeps focus trapped through
  repeated Tab, closes with Escape and returns focus to its trigger;
- the chart alternatives (two tables) are keyboard reachable regions.
Empty, error, forbidden and slow states for each route are covered in `admin-overview`, `admin-users`, `admin-audit` and
`admin-requests` specs.

### Not verified here: real audit effects
The fixture does not reproduce the backend's audit trail. The backend writes `USER_BLOCKED`/`USER_ACTIVATED` on
moderation and entries on request create, update and delete (`bloodRequest.service.ts`). Confirm against the real backend:
1. As admin create a request on `/admin/requests/new`; edit it; cancel it; delete it.
2. Open `/admin/audit-logs` and filter resource `BloodRequest`: one entry per action appears, newest first.
3. Block and unblock a user and confirm the two `User` entries (see `admin-moderation.md`).
4. Confirm the deleted request is gone from `/admin/requests` and `/requests`, and `/admin/requests/<id>` shows
   "Request unavailable".

## Evidence
`tests/session/admin-requests.spec.ts`: list, filters, fallback, error, empty, overflow; create through the wizard (one
POST, admin links, unconfirmed path); detail without assignment controls or matching, edit sending exactly the changed
field, list reflecting it; cancel then delete with confirmations, single delete call, unavailable page, failed delete
kept; handler validation (origin, id, extra fields, missing confirm), 403 for recipient and donor, 401 signed-out,
recipient routes still closed to the admin, admin pages closed to others.

## Limitations
Not run against the real backend or database. The admin list uses the public projection (no contact details), so
contact data appears only on the detail page.
