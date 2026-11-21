# Request sorting and pagination: checkpoint 3B.3

The list reads page, limit, sortBy and sortOrder alongside its filters. Shared
parsers validate each independently. Defaults are page 1, ten requests,
createdAt and desc. Sizes are 5/10/20/50; sorts are createdAt, updatedAt, urgency
and unitsNeeded, ascending or descending. Invalid/repeated values use defaults.

Server pagination uses real totals and preserves filters and sorting. Links
past the last page redirect to the last available page, or page one when empty.
Sort, size and filter changes start at page one. Clear filters retains sort and
size. Page-only navigation preserves in-progress filter edits. The existing
aligned controls stay 44px tall, with a separate row for sort/order/size.

## Manual test

Start the backend and client dev server; open
http://localhost:3000/requests?limit=5.

1. Compare cards, order and totals with GET /api/v1/blood-requests using the same
   page/limit/sortBy/sortOrder/filter query.
2. Click Next/Previous or a page number. Reload and use Back/Forward; records
   and controls should follow the URL.
3. On page two, change a filter, sort or size. Expect page one while retaining
   the other selections. Check Units requested in both sort directions.
4. Open /requests?page=0&limit=bad&sortBy=password&sortOrder=wrong. Expect defaults.
5. Open /requests?limit=5&page=999. Expect the last available page. Filters with
   no matches recover to page one and show the empty state.
6. Check keyboard operation and 360/768/1440px layouts.

Verification: isolated build and six focused browser checks passed, including
listing recovery, history, invalid input, sorting, sizes, boundaries and layouts.
Two live sorted pages matched five and four real backend records respectively.

After a build, run from client:
`npm run test:session -- --grep "home renders|request listing|request filters|malformed URL|pagination and sort|invalid paging"`.
Use the same NEXT_DIST_DIR for an isolated build and its test server.

Suggested manual commit: feat: add request sorting and URL pagination
