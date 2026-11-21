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
