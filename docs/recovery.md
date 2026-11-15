# Recovery and Phase 1 exit

## Boundaries

`app/error.tsx` is the client fallback for errors below the root layout.
`app/(public)/error.tsx` reuses it inside the public layout so page failures retain
navigation. Both render the shared recovery component with Next's `reset`
callback. Retry attempts another render; a persistent failure continues showing
recovery actions. Return home deliberately uses a full document navigation to
escape a broken router tree. Raw error messages, stack traces and private data
are never rendered.

`app/global-error.tsx` replaces the root layout on failure. It supplies its own
HTML, language, title, body and inline styling, with no dependency on the root
fonts, providers or stylesheet. Native controls retain browser keyboard focus.
It offers the same retry and full-navigation choices.

`app/not-found.tsx` remains a Server Component, explains missing pages and links
to the existing home route. Unknown URLs return HTTP 404. Expected missing
records should use Next's `notFound()` in future data routes; authorization and
validation failures should use their dedicated UI, not a generic crash.

## Loading convention

Add a Server Component `loading.tsx` **beside every data-fetching page** as those
routes ship. Its skeleton must resemble that route's cards, list or detail
layout, using the shared skeleton primitives. Keep navigation in the parent
layout, give the loading region one accessible status label, hide decorative
shapes from assistive technology, and honor reduced motion. Use a local Suspense
boundary for a slower subsection rather than blocking unrelated content.

The current home page is synchronous authored content; it has no artificial
delay or loading file. Phase 3 will add its real request preview and matching
loading state. Query-driven updates need explicit pending/error/empty states;
`loading.tsx` does not handle browser query refetches. Preserve URL filters on
retry. Never retry mutations automatically or announce success before the API.

References: [Next error convention](https://nextjs.org/docs/app/api-reference/file-conventions/error)
and [loading convention](https://nextjs.org/docs/app/api-reference/file-conventions/loading).

## Phase 1 decisions and checks

- Layouts, home, not-found and header/footer composition remain server components.
  Error boundaries and navigation are small client entry points; secret-bearing
  modules are not imported into them. Global recovery avoids shared app dependencies.
- Deep red actions, neutral surfaces, semantic status colors, 44px controls,
  visible focus and reduced motion follow the existing design tokens.
- The starter homepage, metadata and favicon are replaced with product branding
  and authored introductory content. No statistics, records or unavailable
  actions are presented. Full public discovery remains Phase 3 work.
- Run `npm run lint`, `npm run typecheck`, `npm run build`, then `npm run test:ui`
  from `client/`. Build and type generation must run sequentially.
- The UI suite checks shared component contrast/keyboard behavior, public and
  role navigation, and recovery at 360/768/1440px. Recovery tests verify real
  production 404 navigation and keyboard activation. Isolated browser fixtures
  induce render errors through the installed Next `ErrorBoundaryHandler`, mount
  the actual fallback components, check persistent failure and successful reset,
  and assert raw errors stay hidden. Global fixtures run without app CSS.
- These isolated fault fixtures are test-only, not shipped failure routes.
  They do not claim server API outage or deployed root-layout failure coverage;
  those are extended with integration work in later phases.

Phase 1 stops here for manual review and commit. Phase 2A introduces typed API
adapters and Query lifecycle management; authentication is not yet implemented.

Verified on 2026-11-15: lint, strict type checking, production build and all
21 Playwright checks passed. Responsive and keyboard checks passed at all three
target widths; retries recovered after the induced fault was cleared, persistent
faults retained recovery actions, and unknown URLs returned 404 before navigating
home. The existing dependency advisories recorded in architecture.md remain a
separate pre-deployment concern.

Suggested commit: `feat: add loading and error recovery foundations`.
