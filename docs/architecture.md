# Frontend architecture

Phase 1 is implemented through checkpoint 1D. See [recovery.md](recovery.md)
for the final boundary decisions, loading conventions and phase exit evidence.
The sections below retain the setup rationale and dependency audit.

Phase 2A adds [API adapters and Query ownership](api-query.md). The root remains
a Server Component and wraps children in a narrow Query provider. Server API and
request-cache modules carry `server-only`; browser imports contain no environment
configuration or secret-bearing modules.

## Phase 1A scope

This commit establishes dependencies, folder ownership, and Server Component
layout boundaries. The existing home page moves under `(public)` without changing
its URL or UI. Auth and workspace groups have layouts but no placeholder pages.
Design tokens and reusable visual components belong to Phase 1B; navigation to
1C; loading/error experiences to 1D; real API/session behavior to Phase 2.

## Folder ownership

| Directory | Responsibility |
| --- | --- |
| `app/(public)` | Public routes and their shared server layout |
| `app/(auth)` | Login/registration routes with interactive form islands |
| `app/(workspace)` | Future admin, donor, and recipient routes and role layouts |
| `components/ui` | Locally owned shadcn/Radix UI components |
| `components/shared` | Domain-independent composed UI used across features |
| `features/auth` | Authentication forms and client session interactions |
| `features/requests` | Discovery, request forms, matching, and owner workflows |
| `features/donations` | Donor profile, availability, and assignment workflows |
| `features/payments` | Contribution checkout and payment views |
| `features/admin` | Metrics, moderation, and audit views |
| `lib/api` | Typed API adapters, response/error normalization |
| `lib/auth` | Server-side session and authorization helpers |
| `lib/validation` | Browser-safe Zod input and URL parameter schemas |
| `lib/utils.ts` | Environment-neutral helpers such as `cn` |
| `hooks` | Reusable interactive hooks; feature-specific hooks stay in features |
| `stores/ui` | Non-sensitive UI preferences only |

Empty feature folders are intentionally tracked with `.gitkeep` files. They
reserve ownership without adding fake functionality, barrel exports, or routes.
The `@/*` import alias resolves from this client repository's root.

## Server and Client Component rules

1. Layouts and pages remain Server Components by default. Keep metadata, initial
   reads, session checks, and secret-bearing code on the server.
2. Add `"use client"` only to the smallest interactive entry point requiring
   state, effects, event handlers, context providers, or browser APIs. Do not add
   it to a layout merely because its children contain interactive components.
3. A Client Component's imported modules enter its client graph. Do not import
   server pages, session helpers, or secret-bearing API adapters from it. Compose
   server-rendered content through `children` or serializable props instead.
4. Every future server-only module in `lib/api` or `lib/auth` must start with
   `import "server-only";`. Name server-specific files `*.server.ts` to make
   reviews clear. Next.js then rejects accidental imports across client boundaries.
5. Shared validation and DTO types must not import server modules, Prisma, or
   backend runtime code. Avoid barrel files that mix client and server exports.
6. Future Query/Zustand providers are narrow client islands. Query owns remote
   records; Zustand owns UI preferences. Tokens and private form drafts never go
   into persistent browser storage.
7. Route groups organize layouts; they do not authorize requests. Phase 2C adds
   route protection and authoritative server checks before private routes ship.

Phase 1B adds `components/shared/form-field.tsx` for the Radix label wrapper.
Phase 1C adds client navigation islands for pathname detection and Radix/Zustand
drawer behavior. Their imports contain no server-only runtime modules. Layouts,
header/footer composition and other presentation components remain server-compatible.
Auth and feature integration checks will extend verification as those modules
are introduced. See [navigation.md](navigation.md) for state ownership and tests.

## UI foundation

`components.json` configures shadcn for TypeScript, React Server Components,
Tailwind 4, Radix primitives, and Lucide icons. Tailwind 4 uses a blank config path
and the existing `app/globals.css` entry. `lib/utils.ts` combines `clsx` with
`tailwind-merge` for class composition. The primitives and supporting packages
were installed in Phase 1A. Phase 1B implements the theme and shared presentation
components; see [design-system.md](design-system.md) for their contracts and checks.

Reference: [shadcn manual setup](https://ui.shadcn.com/docs/installation/manual)
and [components.json](https://ui.shadcn.com/docs/components-json).

## Verification and commit boundary

From `client/`, run `npm run lint`, `npm run typecheck`, and `npm run build`.
Type checking generates Next route types before running strict TypeScript, so it
also works from a fresh checkout. Do not run build and type generation concurrently.
Review imports and ensure any future server module has its `server-only` marker.

Commit frontend changes from `client/`. The OpenSpec task tracker lives outside
this Git repository and is not part of the frontend commit. Phase 1A ends before
design system implementation. Suggested message:

`chore: configure frontend feature architecture and dependencies`

### Dependency audit at setup

On 2026-11-15, `npm audit` reported 20 advisories (1 low, 9 moderate,
9 high, 1 critical), including the existing pinned Next.js 16.1.6.
Phase 1A retains the approved framework baseline. Dependency remediation is
outstanding before production deployment; passing build/type checks does not
resolve these advisories.

Moving a route can leave an old development validator in `.next/dev/types`
referencing the previous path. During setup, that generated validator was backed
up with a non-TypeScript extension before regenerating route types. These ignored
build artifacts are not part of the commit; no TypeScript checks were weakened.
