# Home page ? checkpoint 3A.1

The public home page uses Server Components and a streamed Suspense boundary
for the request preview. Its existing server API adapter makes an anonymous,
uncached request for the three newest OPEN requests. Zod validates the public
DTO before rendering. No session tokens or private contact data are requested.
Dates use an explicit Asia/Dhaka timezone. The hero, community guidance and
registration/login links stay available when the API fails.

The preview has a loading skeleton, a genuine empty state and an unavailable
state. Try again performs a document navigation to `/`, repeating the server
fetch. Cards show actual requested units, hospital details and urgency, with
no fabricated totals or testimonials. Links lead to implemented login and
registration routes; public discovery/detail links arrive in later checkpoints.

## Manual test

Run the backend and `npm run dev` in client with API_BASE_URL and APP_ORIGIN
configured. Open http://localhost:3000/.

1. Compare the preview with GET /api/v1/blood-requests?status=OPEN&limit=3&page=1&sortBy=createdAt&sortOrder=desc.
2. Follow See current requests, Join the community, Sign in as a donor and
   Get started. Confirm the section scroll, registration and login destinations.
3. Check 360, 768 and 1440 pixel widths. Use Tab to reach links, check visible
   focus and activate them with Enter. Check long hospital/patient text wraps.
4. In a disposable development environment with no OPEN requests, check the
   empty state. Do not delete shared records merely to exercise this state.
5. Stop your local backend, reload, and confirm the unavailable state while
   the rest of the page remains usable. Restart it and choose Try again.

The focused Playwright test exercises populated/empty/unavailable responses,
retry recovery, registration navigation and overflow at all three widths using
the existing isolated auth test backend. It does not mutate real request data.
Build before running it: npm run test:session -- --grep "home renders".
Use NEXT_DIST_DIR for an isolated build while the normal dev server runs.

Suggested manual commit: feat: build home page with live request preview
