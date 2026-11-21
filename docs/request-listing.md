# Public request listing ? checkpoint 3B.1

The `/requests` route is an explicitly dynamic Server Component. It fetches
GET /blood-requests?page=1&limit=10&sortBy=createdAt&sortOrder=desc using the
existing server-only adapter and public Zod DTO. No credentials are forwarded.
Explicit dynamic rendering keeps builds independent of backend availability.

Cards show the public patient name, blood group, requested units, urgency,
hospital, date and status. Only OPEN requests show the donor login link.
MATCHED/FULFILLED/CANCELLED cards explain their state without an acceptance
control. These links open the donor workspace; they do not accept a request.
Detail links are deferred until the public detail page is implemented.

This checkpoint shows the newest ten records and the backend total. Search and URL filters are now implemented in checkpoint 3B.2 (see request-filters.md).
Sorting and page navigation are now implemented in 3B.3; see request-pagination.md.
The parent task 3.3 is now implemented across the three checkpoints.

Route loading shows an accessible skeleton. Empty responses show a join action.
Failed or invalid API responses reach the route error boundary, whose retry
reloads the document and repeats the server fetch. Raw backend errors are not
shown in the page. Public header/mobile navigation and footer link to the list.

## Manual test

Run the backend and client dev server, with API_BASE_URL and APP_ORIGIN configured.
Open http://localhost:3000/requests.

1. Compare the cards/order/count with the endpoint above. Check requested units,
   blood groups, hospital details, dates and statuses.
2. Verify closed or matched cards do not offer donor login; open cards link to
   /login?returnTo=%2Fdonor. Join the community opens /register.
3. Review 360/768/1440px and keyboard focus. Use the public menu/footer to open
   the page and confirm the active navigation item.
4. Stop the local API and reload. Expect recovery actions with no stale cards.
   Restart the API and choose Try again to load the real records.
5. Use a disposable empty development database to check No requests yet. Do not
   remove shared records simply to test this state.

Verification: production build, lint and TypeScript passed. Focused Playwright
checks use the isolated fixture backend for delayed reads, four statuses,
empty/error responses, reload recovery, navigation and three viewport widths.
The existing home check also passed after extending the shared fixture.
The running frontend matched all nine live API records in order.

From client, build before running:
`npm run test:session -- --grep "home renders|request listing"`.
An isolated NEXT_DIST_DIR build avoids sharing generated output with next dev.

Suggested manual commit: feat: integrate public request listing
