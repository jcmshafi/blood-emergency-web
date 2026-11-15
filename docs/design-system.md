# Design system — Phase 1B

## Tokens

The application uses a deliberate light theme: warm neutral backgrounds, white
cards, deep red primary actions, and semantic success/warning/info surfaces.
`app/globals.css` defines CSS variables and maps them into Tailwind utilities.
Do not use raw color values in feature components. Status always has visible text
and an icon, so color is not the only cue. A dark theme is not implemented.

Use Tailwind's 4px spacing scale: `gap-2` for related controls, `gap-4` for groups,
`gap-6` between sections; cards use `p-5 sm:p-6`. Use rounded-md controls and
rounded-lg containers. Typography uses Geist with a system fallback: text-xs for
badges, text-sm for labels/supporting text, text-base for inputs/body, text-lg for
section labels, text-2xl for page headings, and text-3xl for metric values.

Keyboard focus uses a 2px deep-red outline with 3px offset. Buttons and inputs
have a minimum 44px height. Animations and transitions respect reduced-motion
preferences. Normal-sized semantic text pairs are tested at WCAG AA's 4.5:1.

## Component contracts

- `Button`: native button with primary/secondary/outline/ghost/destructive variants.
  Defaults to `type="button"` to avoid accidental form submission. Set `type="submit"`
  explicitly for forms, and provide `aria-label` for icon-only controls. For links,
  use `buttonVariants` on a Next Link, preserving native anchor behavior.
- `Input`: native input supporting refs, form registration, disabled and invalid
  state. It does not invent validation rules or manage form state.
- `FormField`: a small Client Component using Radix Label. Supply a unique `id`,
  label, optional hint/error, and render the control with the supplied attributes.
  It connects accessible descriptions and errors. Compose it inside a client
  React Hook Form/Zod form; spread registration props and the field attributes
  onto the actual input. `required` announces the requirement; the form schema
  remains responsible for validation. Do not pass the render function from a
  Server Component across a client boundary.
- `StatusBadge`: supply a human-readable label and semantic tone. Domain features
  own backend-status mappings; this primitive does not guess their meaning.
- `StatCard`: displays a supplied value, including zero, label, optional description
  and decorative icon. It never manufactures statistics or trends.
- `DataTable<T>`: typed columns, rows and stable row keys. Provides a caption,
  column/row headers, and a labelled keyboard-focusable horizontal scroll region.
  Empty rows render EmptyState. Feature code owns sorting, pagination, URL state,
  and API calls. Keep a visible row header in the first column when possible.
  It stays server-compatible; use it inside a client island if cell renderers
  contain interactive state. Do not pass function props across server/client boundaries.
- `EmptyState`: contextual title, explanation, optional recovery action.
- `Skeleton`, `StatCardSkeleton`, `TableSkeleton`: decorative placeholders with a
  single accessible loading announcement per composed skeleton. Route loading
  files arrive in Phase 1D and feature phases.

All components other than FormField are server-compatible by default. Adding an
event handler belongs in an interactive feature island, not in a server page.
No component fetches data, persists state, or grants authorization.

## Verification

From `client/`:

```sh
npx playwright install chromium
npm run lint
npm run typecheck
npm run build
npm run test:ui
```

UI tests render actual component HTML with production-compiled Tailwind CSS in
headless Chromium. Fixtures exist only under `tests/ui`, never as app routes or
core workflow data. Checks cover 360/768/1440px viewport containment, table
scrolling, keyboard focus/activation, disabled-button skipping, field descriptions,
empty-state recovery, reduced motion and text contrast. Screenshots are written
to ignored `test-results/`. This verifies native presentation and semantics,
not future React Hook Form integration, hydration, or backend behavior.

Phase 1B ends before navigation implementation. Manual commit message:

`feat: add accessible design tokens and shared components`

Verified on 2026-11-15: lint, strict type checking, production build, and all five
Chromium checks passed. Screenshot review confirmed the 360px and 1440px layouts;
the 768px layout passed automated containment and keyboard checks. Existing
dependency audit findings recorded in architecture.md remain unresolved.
