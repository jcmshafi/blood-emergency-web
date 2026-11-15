# Blood Donation & Emergency Assistance - Frontend

Next.js App Router frontend for the existing blood-donation API. Phase 1
establishes project structure, reusable UI, responsive navigation and recovery.
Phase 2A adds validated API adapters and identity-scoped Query infrastructure.
The home page contains a product introduction. Authentication and feature API
workflows arrive in later phases.

## Local development

Use Node.js 24 LTS and npm (this repository tracks package-lock.json).
Run from this client directory:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No backend environment variables are required for
Phase 1. The existing Google-font setup requires network access during builds.

## Checks

Run these sequentially:

```sh
npm run lint
npm run typecheck
npm run build
npm run test:api
npm run test:ui
```

Type checking generates route types and runs TypeScript with strict enabled.
Use npm start to serve the production build.

## Architecture

See [architecture and component boundaries](docs/architecture.md) for folder
ownership, server/client rules, UI setup, and the current phase boundary.
See the [design system](docs/design-system.md) for component contracts, tokens,
and responsive/keyboard verification commands.
See [navigation](docs/navigation.md) for public/role menu contracts, drawer state,
and production-browser checks.
See [recovery and Phase 1 exit](docs/recovery.md) for error boundaries, loading
conventions, test coverage and current limitations.
See [API and Query foundation](docs/api-query.md) for server configuration,
response contracts, retry/cache ownership and the real-backend smoke check.

Installed foundations: Tailwind CSS, Radix/shadcn tooling dependencies, TanStack
Query, Zustand, React Hook Form, Zod, Sonner, and Lucide. Installed dependencies
do not mean their feature integrations are already implemented.

## Manual commits

Review and commit from this client repository. Suggested Phase 2A message:

```text
feat: add typed API adapters and query providers
```

Backend changes and the parent OpenSpec task tracker are outside this frontend
repository. Continue with Phase 2B only after reviewing this checkpoint.
