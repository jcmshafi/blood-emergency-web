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
