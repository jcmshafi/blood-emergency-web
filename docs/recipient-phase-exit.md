# Recipient phase exit - 4D.2

## Recorded evidence
- ESLint, TypeScript and production build pass.
- Full controlled session suite: 43 pass. The only 2 failures (About, How it works canonical URL) are a pre-existing APP_ORIGIN mismatch (test expects localhost:3000, build embeds 3001) and are unrelated to recipient code.
- Live backend (13034) tests pass: recipient overview and owned list match real API summaries; profile save, reload persistence and restore of the demo recipient's phone.
- New `tests/session/recipient-phase-exit.spec.ts` (5 tests):
  - Six routes (`/recipient`, `/requests`, `/requests/new`, `/requests/[id]`, `/requests/[id]/edit`, `/profile`) return 200 at 360px, send `Cache-Control` no-store/private, are `noindex`, show an h1, have no horizontal overflow and no page errors; each has a `loading.tsx` skeleton; `error.tsx` boundaries and the request `not-found.tsx` exist.
  - Backend 503 on overview, list and detail shows "Try again", which recovers once the backend returns.
  - Mobile (360x740) wizard keyboard flow: Enter advances, focus moves to the step heading, invalid Enter focuses/marks the invalid field, Back via keyboard keeps values.
  - Double-click on edit and profile sends exactly one PATCH.
  - Cache isolation: API responses are no-store; a second recipient sees "Request unavailable" for the first owner's detail and edit form (no data in DOM); an admin cookie is redirected to /admin; after the session cookie is cleared, browser Back to a private page lands on login with no private content.
- Earlier checkpoint tests still cover wizard create duplicate-lock, edit, actions and assignment actions (see their docs).

## Findings
No product-code defects were found; no fixes were needed.

## Limitations
- Logout is a hard navigation, which discards the in-memory Router Cache and TanStack Query cache; this was verified by design/code and the Back-navigation test, not by a dedicated multi-tab test.
- The opt-in live lifecycle test (creates records) was not re-run in this gate.
- Deliberate 503 server log lines appear during the failure tests.

## Re-run (from client/)
```powershell
npm run lint; npm run typecheck; npm run build
npx playwright test --config playwright.session.config.ts recipient-phase-exit
npx playwright test --config playwright.public-live.config.ts recipient-profile recipient-overview
```
