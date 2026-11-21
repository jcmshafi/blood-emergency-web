# Public recovery and metadata audit — 3C.2

## Home page (`/`)

The home title now uses the root title template once. Canonical and Open Graph
URLs use `APP_ORIGIN` (local fallback `http://localhost:3000`). Set `APP_ORIGIN`
to the deployed frontend origin before building/starting production.

The streamed request preview now uses three responsive card skeletons, matching
the loaded content, with one accessible loading announcement and reduced-motion
support from the shared Skeleton primitive. A public segment `loading.tsx`
provides a navigation fallback; the more specific request-route loading files
still take precedence. The existing inline Suspense boundary keeps the home
hero and account links available during the API read.

Empty results still offer registration. HTTP errors and disconnected upstream
responses show the unavailable state; Try again reloads the document and repeats
the server fetch. Unexpected rendering errors retain the public error boundary.
The page has no URL-reading client island requiring an additional Suspense
boundary. Media consists of decorative SVG icons, CSS and optimized `next/font`
fonts; no raster image requires `next/image` on this page.

### Manual check

Start the backend normally and run `npm run dev` in `client/` with its existing
`API_BASE_URL` and `APP_ORIGIN` environment settings.

1. Open `http://localhost:3000/`. The browser title should be
   `Connect with blood donors | Blood Emergency` with the site name appearing
   once. Inspect the document head: canonical and `og:url` point to the configured
   frontend origin, and title/description tags describe the home page.
2. At 360, 768 and 1440px, reload with a slow connection. The preview should show
   card-shaped placeholders before real requests; the hero/account links remain
   available. There should be no horizontal overflow or hydration errors.
3. Stop only your local backend and reload. Expect the unavailable message rather
   than an empty-list message. Restart it and activate Try again; real cards return.
4. For an already-empty disposable database, expect the no-open-requests message
   and working registration link. Do not delete shared records for this check.

Automated checks use controlled populated, empty, slow, HTTP 503 and disconnected
API responses. They verify retry, rendered metadata, loading replacement, lack of
hydration errors, registration navigation and responsive overflow. These checks
do not modify real records.

Result: lint, TypeScript, isolated production build, both home browser tests,
and strict OpenSpec validation passed. Production browser tests reported no
hydration errors. Local deployment/manual checks remain user-owned.

Changed files relative to `client/`:

- `app/(public)/page.tsx`
- `app/(public)/loading.tsx`
- `features/requests/home-preview-skeleton.tsx`
- `tests/session/home.spec.ts`
- `tests/fixtures/auth-backend.mjs`
- `docs/public-recovery-audit.md`

Suggested commit: `fix: complete recovery and metadata for home`

User manual test and commit: pending. Task 3.5 remains incomplete until the
remaining pages are audited. Next page: About, then How It Works, request listing,
and request detail, stopping after each page requiring fixes.

## About page (`/about`)

The title now renders as `About | Blood Emergency`. Canonical and Open Graph
metadata identify `/about`, using the same `APP_ORIGIN` convention as home.
About is statically generated: set `APP_ORIGIN` before the production build,
and rebuild when changing the deployment origin. Local fallback is
`http://localhost:3000`.

This Server Component has no API read, collection, form or URL-reading client
island. API-specific skeletons, empty states and Suspense are not applicable.
It inherits the public navigation loading fallback and error boundary for
unexpected rendering failures. Decorative SVG icons are hidden from assistive
technology; fonts use the root `next/font` configuration. No raster image needs
optimization. No new client boundary or backend dependency was introduced.

### Manual About check

With the normal frontend running, open `http://localhost:3000/about`:

1. Check the exact browser title above. In the document head, canonical and
   `og:url` should point to your configured origin plus `/about`; Open Graph
   title and description should describe About, not the home page.
2. Stop only the local backend and reload About. All About content should remain
   visible. Restart the backend afterwards.
3. Check 360, 768 and 1440px layouts for overflow. Tab to Join the community and
   press Enter: registration should open. Sign in should target `/login`, and
   See current requests should target the home request section.
4. Confirm the browser console has no hydration errors.

The focused production-browser test covers rendered metadata, unavailable
upstream data, responsive widths, keyboard activation and hydration errors.
It uses a controlled disconnected request endpoint without changing real data.

Verification: lint, TypeScript, isolated production build, the focused About
browser test and strict OpenSpec validation passed. The production build retains
static generation for `/about`.

Changed files relative to `client/`: `app/(public)/about/page.tsx`,
`tests/session/about.spec.ts`, and `docs/public-recovery-audit.md`.

Suggested commit: `fix: complete recovery and metadata for about`

User manual test and commit: pending. Task 3.5 remains incomplete. Next audit:
How It Works, then request listing and request detail, with one page per stop
when fixes are needed.

## How It Works (`/how-it-works`)

The title now uses the root template once: `How It Works | Blood Emergency`.
Canonical and Open Graph metadata identify `/how-it-works` under `APP_ORIGIN`.
This route is statically generated, so configure that origin before building
production and rebuild if it changes. Local fallback is `http://localhost:3000`.

The static Server Component has no backend read, collection empty state, form,
or `useSearchParams` island. API skeletons and additional URL Suspense are not
applicable. It inherits the public loading fallback and rendering error boundary.
FAQ disclosure uses native `details`/`summary`, and journey links use native
anchors. Decorative SVGs and the root optimized fonts need no raster-image work.

### Manual How It Works check

Run the frontend normally with `npm run dev` in `client/`, then open
`http://localhost:3000/how-it-works`.

1. Confirm the exact browser title above. Inspect canonical and `og:url`: both
   should use the configured frontend origin and `/how-it-works`. Description
   and Open Graph title should describe this page.
2. With the local backend stopped, reload. All instructions and FAQs should
   remain usable. Restart the backend afterwards.
3. Check 360, 768 and 1440px widths for overflow. Use Tab/Enter on the journey
   links: they should navigate to `#recipients` and `#donors` respectively.
4. Focus each FAQ summary; Enter should open its answer and Space should close
   it. Check that both account links open registration and Sign in opens login.
5. Confirm there are no hydration errors in the browser console.

The focused production-browser test covers metadata, disconnected upstream,
responsive overflow, journey anchors, keyboard FAQ disclosure, account link
destinations, login navigation and hydration errors using controlled fixtures.
No real accounts or requests are changed.

Verification: lint, TypeScript, isolated production build, focused browser test
and strict OpenSpec validation passed. The route remains statically generated.

Changed files relative to `client/`: `app/(public)/how-it-works/page.tsx`,
`tests/session/how-it-works.spec.ts`, and `docs/public-recovery-audit.md`.

Suggested commit: `fix: complete recovery and metadata for how it works`

User manual testing and commit: pending. Task 3.5 remains incomplete. Next audit:
request listing, then request detail, stopping after each page requiring fixes.

## Request listing (`/requests`)

The title uses the root template once: `Blood requests | Blood Emergency`.
Canonical and Open Graph metadata use `APP_ORIGIN` and the base `/requests` URL.
Filter/sort/pagination variants remain shareable through their actual URLs;
canonical metadata consolidates those views under the discovery page.

Route loading now shows labelled filter placeholders and six request-card
skeletons using the same responsive columns as real cards. Decorative skeletons
are hidden from assistive technology behind one loading announcement; the shared
Skeleton supports reduced motion. The existing URL form Suspense boundary stays
in place. Empty lists offer registration, unmatched filters offer View all
requests, and the error boundary reloads the current URL to retry the server read.
No raster images need optimization; icons and root optimized fonts remain.

### Manual listing check

Run the backend and frontend normally, then open
`http://localhost:3000/requests?status=OPEN&sortOrder=asc`.

1. Verify the exact title above, page description, and canonical/`og:url` pointing
   to the configured frontend origin plus `/requests` without filter parameters.
2. Reload with a slow connection: expect filter and card placeholders followed
   by real results. Check 360, 768 and 1440px layouts for overflow.
3. Stop only the local backend and reload the filtered URL. Expect Try again.
   Restart it and retry: the URL, OPEN status and ascending sort must remain,
   and real results should return.
4. Search for a value absent from the data. Expect No matching requests; View
   all requests should clear the URL filters and restore the list. Check the
   no-requests registration action only in an already-empty disposable database.
5. Confirm there are no hydration errors. No real records need to be changed.

Focused tests cover slow/populated/empty/503/disconnected reads, retry with URL
state preserved, metadata, unmatched-filter recovery and responsive overflow.
Controlled failure checks use fixtures rather than modifying real data.

Verification: lint, TypeScript, isolated production build and both focused
listing browser tests passed. Expected server error logs were produced by the
deliberate disconnected/503 cases, and retry assertions passed.

Changed files relative to `client/`: `app/(public)/requests/page.tsx`,
`app/(public)/requests/loading.tsx`, `tests/session/requests.spec.ts`,
`tests/session/request-recovery.spec.ts`, and `docs/public-recovery-audit.md`.

Suggested commit: `fix: complete recovery and metadata for request listing`

User manual testing and commit: pending. Task 3.5 remains incomplete until the
final public page audit: request detail.

## Request detail (`/requests/[id]`)

The title now uses the root template once: `Request details | Blood Emergency`.
`generateMetadata` validates the UUID and creates canonical/Open Graph URLs for
that request under `APP_ORIGIN`. Metadata uses generic public copy, without
patient/account/contact data or an extra API fetch. Missing records retain the
not-found view and Next.js noindex metadata.

The loading view matches the detail/next-action two-column layout and stacks on
mobile. Skeletons use one accessible status announcement and reduced-motion
support. The existing account-action Suspense boundary remains; there is no
URL-reading client island. Unavailable requests use the inherited error boundary
and retry at the same URL. A missing record uses not-found rather than an empty
collection state. No raster media requires optimization.

### Manual detail check

With the backend and frontend running normally, open `/requests`, then choose
View request details on a real card.

1. Confirm the title above. Inspect canonical and `og:url`: both must identify
   this exact request under the configured frontend origin. Share metadata must
   not contain contact details or other private data.
2. Reload under a slow connection; expect detail and action placeholders before
   the real content. Check 360, 768 and 1440px layouts and the browser console.
3. Stop only the local backend and reload. Restart it and choose Try again:
   the same request should return without changing the URL.
4. Open `/requests/not-a-uuid` and a valid UUID absent from the database. Expect
   Request not found, a browse link, and a robots noindex tag in the document.
5. Verify the anonymous login link and each demo role's own workspace link.

Tests cover metadata, slow/disconnected/503 reads, same-URL retry, invalid/missing
IDs with noindex, safe fields, roles, blocked/refreshable sessions, closed requests
and responsive layout. Failures use controlled fixtures; real records are untouched.

Verification: lint, TypeScript, isolated production build and all four detail
browser tests passed. Strict OpenSpec validation passed. All five public pages
have now completed the 3C.2 implementation audit; task 3.5 is complete. Earlier
per-page pending notes describe the handoff state at that time; user manual
testing and commit outcomes remain unconfirmed unless separately reported.

Changed files relative to `client/`: `app/(public)/requests/[id]/page.tsx`,
`app/(public)/requests/[id]/loading.tsx`, `tests/fixtures/auth-backend.mjs`,
`tests/session/request-detail.spec.ts`, and `docs/public-recovery-audit.md`.

Suggested commit: `fix: complete recovery and metadata for request detail`

User manual testing and commit: pending. Next checkpoint is 3C.3, the public
discovery phase exit, which performs the combined actual-API and navigation audit.
