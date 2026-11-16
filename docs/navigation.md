# Navigation — Phase 1C

## Public shell

The public Server Component layout composes `SiteHeader`, its content target,
and `SiteFooter`. The header provides a keyboard-visible skip link and a branded
home link. Only `PublicNavigation` and its responsive drawer need client state.
`PublicNavigation` derives active state from Next.js `usePathname`.

The only live public destination in this phase is Home. Add entries to
`publicNavigation` in `lib/navigation.ts` as actual routes ship; do not expose
future login/about/request routes or filler links. Phase 1D replaces the starter
with a product introduction; API-backed home discovery arrives in Phase 3.

## Role navigation primitive

`WorkspaceNavigation` accepts a verified `role`, `currentPath`, and explicit
`enabledPaths`. It intersects the enabled paths with that role's menu. Pass only
implemented destinations. Overview links match exactly; nested route sections
match at a slash boundary, avoiding collisions such as `/history-other`.

The workspace shell mounts this navigation using the role verified by the
server-side current-user resolver. The proxy performs an optimistic cookie
check, while server guards authorize every workspace render. Menu filtering is
presentation, never authorization, and there is no role selector or fabricated
session in the product.

## Drawer and state behavior

- At widths below 768px, a labelled Menu button opens a Radix Dialog drawer.
- Focus moves into the dialog, remains trapped there, and returns to the trigger
  when closed by Escape, the Close button, or a link selection.
- At 768px and above, links are inline for the public header and vertical for the
  workspace variant. A resize closes any open drawer and moves focus to the first
  desktop link instead of its now-hidden trigger.
- Changing the pathname closes the drawer. Changing workspace role remounts the
  menu with a closed initial state.
- Each navigation instance creates its own Zustand vanilla store. The only data
  is `isOpen`, with a `setOpen` action. There is no module-global mutable store,
  storage middleware, user profile, token, or persisted authentication data.

Patterns follow [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)
and [Zustand's per-request store guidance](https://zustand.docs.pmnd.rs/learn/guides/nextjs.html).

## Verification

Run from `client/` in sequence:

```sh
npm run lint
npm run typecheck
npm run build
npm run test:ui
```

Playwright starts the production Next server on port 3100 and shuts it down after
tests. Keep this port free. Public-shell checks exercise the actual hydrated Next
page at 360/768/1440px, skip-link focus, active links, mobile Escape/focus return,
and absence of browser errors. The existing design-system checks still run.

Role menus are tested with actual React, Radix and Zustand code bundled by
development-only esbuild into an isolated intercepted document. These fixtures
are never app routes or backend records. Each role is checked for its own links,
focus wrapping, link-click dismissal, resize behavior and empty browser storage.
Store tests also check independence and the absence of identity fields.

Suggested manual commit from `client/`:

`feat: add responsive public and workspace navigation`
