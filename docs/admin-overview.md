# Admin overview and charts — 6A

Route: `/admin` (Server Component). Data: one server-side read of `GET /admin/dashboard-stats` through
`features/admin/stats-data.server.ts`, validated by `dashboardStatsSchema`. Administrator only; the backend re-checks
the role on every call, and a 401 shows session recovery while a 403 shows the blocked-access message.

## What is shown
- **Cards** (People, Requests and donations, Payments): each value is the API field formatted with `en-GB` grouping.
  Nothing is derived or invented. Completed payment volume has no currency symbol because the API does not return one.
- **Distributions** (blood group, urgency): for each, a visible table and a chart of the same rows.
  - The table (`DataTable`, real `<table>` with caption, column and row headers) is the authoritative view and works
    without JavaScript. Columns: category, request count, share.
  - Rows always list every known category in a fixed order (8 blood groups, 3 urgency levels). A category missing
    from the API response is shown as 0 because the backend only groups values that exist. Unknown keys are ignored.
  - Share is the row's count divided by the sum of the displayed rows, so it is internally consistent with the table.
- **No trends:** the backend returns current totals only, so no time series, growth rates or comparisons are shown,
  and the page says so. The backend caches the stats for up to 30 seconds; the page says figures can be that old.
- **Empty state:** with no requests, each distribution shows "No requests yet" instead of an empty chart.

## Charts
`distribution-chart.tsx` (Recharts bar chart) is loaded through `next/dynamic` with `ssr: false` from
`lazy-chart.tsx`, so Recharts is a separate browser chunk fetched only on `/admin`; other routes (checked on `/donor`)
do not load it. While it loads, a "Loading chart..." status is shown, and the tables are already on the page.
The chart wrapper has `role="img"` and an `aria-label` listing every category and value (for example
"Requests by blood group: O+ 30, O- 13, ..."), so assistive technology gets the same data without the SVG. Bars use the
brand colour; meaning is carried by axis labels and the table, never by colour alone. Animation is off.

## Failure behaviour
A 5xx or network error raises the route error boundary ("Try again" reloads); the loading route shows skeletons with a
"Loading platform data" status. Internal fields in the response (for example anything beyond the contract) are dropped by
the schema and never rendered.

## Evidence
`tests/session/admin-overview.spec.ts` (fixture backend): heading and title; all nine card values match the fixture API
exactly; both tables (row count, counts, percentages, unknown key ignored); two labelled chart images with the SVG
rendered; recharts absent from the donor route's scripts; no hydration errors; no horizontal overflow at 360/768/1440;
empty data; 503 then retry; 403; slow load skeleton; donor redirected to `/donor`; signed-out redirected to login.

## Manual check
1. Sign in as the demo admin and open `/admin`. Compare each card with `GET /api/v1/admin/dashboard-stats`.
2. The blood-group and urgency tables should equal `requestsByBloodGroup` / `requestsByUrgency`; groups with no
   requests read 0.
3. Charts appear after the tables; tab through the page and confirm the tables are reachable and scroll on a 360px width.
4. Network tab on `/donor`: no Recharts chunk is requested.

## Limitations
Not run against the real backend. Charts are verified structurally (SVG present, labelled), not pixel by pixel.
The cards never show a trend because none exists in the API.
