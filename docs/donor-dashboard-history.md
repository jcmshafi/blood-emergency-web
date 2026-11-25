# Donor dashboard and history — 5A

`/donor` and `/donor/history` are Server Components backed by the authenticated
`GET /donations/my-history` endpoint (backend checkpoint 5-BE). The role is verified before
any read, and only the HTTP-only access token is forwarded. The donor ID is never sent;
private reads use no-store and nothing is cached across accounts.

## /donor
- Cards: completed donations, active assignments, accepted requests, cancelled. They come from
  the API `summary`, so they stay correct beyond the five-row preview (`limit=5`).
- Eligibility card shows last completed donation, next eligible date and days remaining from
  the backend's 90-day cooldown, plus availability. It is scheduling guidance, not medical clearance.
- Recent assignments link to `/donor/history`. A donor with no assignments sees zeros, "None
  recorded" and an honest empty state.

## /donor/history
- URL state: `status`, `sortBy` (createdAt/updatedAt/completedAt), `sortOrder`, `limit` (5/10/20/50)
  and `page`. Only non-default values appear in the URL. Changing a filter resets the page.
  Each parameter is normalized independently, so a bad value never erases the others.
- Summary cards and eligibility ignore the filter and page. Out-of-range pages redirect to the last page.
- Handles 401 (session recovery), 403 (access unavailable), loading skeletons and retryable errors.

## Manual check
Use a Donor account. Compare `/donor` cards with the `/donations/my-history` response. Open
`/donor/history?limit=5&status=COMPLETED&page=2`, then change filters, use Back/Forward, and try
`?status=BOGUS&limit=999` (falls back to defaults). Check 360/768/1440px. After completing an
assignment (API) the eligibility card should show last donation + 90 days.
