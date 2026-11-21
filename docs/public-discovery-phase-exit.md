# Public discovery phase exit — 3C.3

## Recorded evidence

- Client ESLint, TypeScript and isolated production build passed.
- All 14 focused public-page tests passed against the controlled test backend:
  metadata, slow/empty/disconnected/503 responses, retry, safe detail fields,
  role-aware actions, missing records/noindex, URL validation, filters, sorting,
  pagination and browser history. Deliberate failure logs are expected.
- All three live discovery tests passed against the running real backend at
  `http://localhost:13034/api/v1`, using the isolated production frontend on 3102.
  Each test visits `/`, `/about`, `/how-it-works`, `/requests` and an existing
  `/requests/[id]` at one of 360/768/1440px. They check headings, shared navigation,
  overflow, keyboard skip links and mobile menu focus restoration.
- Live list/detail field sets match the public DTO. Rendered patient/hospital
  values and filtered/sorted card order match real API responses. Reload and
  browser history preserve controls; keyboard activation opens a real detail.
  No browser page errors or hydration mismatches were observed.
- The backend public HTTP contract test passed, including projections, rejected
  malformed queries, deterministic sorting, missing IDs and versioned cache keys.
  Redis was unavailable during the test; the backend reported its in-memory
  fallback. No backend files or real records were changed by this checkpoint.

These are local automated results, not a deployed production acceptance test or
a claim that the user has completed manual testing/commits.

## Public API contract

The earlier 3-BE checkpoint changed anonymous list/detail endpoints to expose
only `id`, `patientName`, `bloodGroup`, `unitsNeeded`, `unitsFulfilled`,
`hospitalName`, `hospitalAddress`, `urgency`, `status`, `createdAt`, `updatedAt`.
Requester identity, contact numbers, coordinates, notes, assignments and donor
profiles are excluded. List responses retain `{ data: { meta, result } }`; detail
retains `{ data: request }`. Invalid queries/UUIDs return 400; missing/deleted
records return 404. The frontend renders malformed detail IDs as not-found.

The `cache:blood-requests:public-v2:` namespace prevents reuse of old private
responses. The complete backend contract is in `server/PUBLIC_REQUEST_API.md`.
Private workspace detail and matching authorization remain future 4-BE work.
`unitsFulfilled` measures accepted capacity, not completed physical donations.

## Re-run

Keep the real backend running with at least one existing request. The live test
does not seed, log in, modify data or stop the backend. Set `PUBLIC_TEST_API_URL`
to override the default backend URL; the test and frontend share that setting.
Ports 3101 (fixtures) and 3102 (live frontend) must be available.

From `client/` in PowerShell:

```powershell
$env:NEXT_DIST_DIR='.next-phase3-check'
$env:APP_ORIGIN='http://localhost:3101'
npm run lint
npm run build
npx tsc --noEmit
npm run test:session -- --grep 'home metadata|home renders|about metadata|how it works metadata|public detail|request listing|request metadata|request filters|malformed URL|pagination and sort|invalid paging'
npx playwright test --config playwright.public-live.config.ts
```

APP_ORIGIN above aligns static metadata with the fixture run. Configure your
actual deployed origin before a deployment build. Next may add the isolated
output directory to tsconfig; review generated-only changes before committing.
From `server/`, `npm test` re-runs the projection/query contract checks.

## Manual phase check

1. Run the normal frontend and backend. Visit all five routes above, selecting
   a real detail from the listing. Check 360/768/1440px widths and readable content.
2. Use Tab/Enter for Skip to content, public navigation and detail links. At
   mobile width, open the menu and press Escape; focus should return to Menu.
3. Apply blood group/status filters and ascending units sorting. Compare with
   the corresponding API URL, reload, visit a detail and return with Back.
   Controls and results should remain consistent.
4. Follow the per-page recovery instructions in `docs/public-recovery-audit.md`
   for empty, slow, missing-record and unavailable cases without deleting data.

User manual testing and commits remain unconfirmed. The preceding detail audit
was still uncommitted at the start of this checkpoint and has been preserved.

New files for this gate, relative to `client/`:

- `playwright.public-live.config.ts`
- `tests/public-live/discovery.spec.ts`
- `docs/public-discovery-phase-exit.md`

Suggested evidence commit: `test: verify public discovery phase exit`

Next: **4-BE.1 — Owned request list API**. This is a separate backend checkpoint
and backend commit, required before recipient frontend integration.
