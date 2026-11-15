# Blood Donation & Emergency Assistance - Frontend

Next.js App Router frontend for the existing blood-donation API. Phases 1A–1C
establish project structure, reusable UI, and responsive navigation. Product pages, authentication,
and API workflows arrive in later phases. The home page remains the starter.

## Local development

Use Node.js 24 LTS and npm (this repository tracks package-lock.json).
Run from this client directory:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No backend environment variables are required for
Phase 1A. The existing Google-font setup requires network access during builds.

## Checks

Run these sequentially:

```sh
npm run lint
npm run typecheck
npm run build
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

Installed foundations: Tailwind CSS, Radix/shadcn tooling dependencies, TanStack
Query, Zustand, React Hook Form, Zod, Sonner, and Lucide. Installed dependencies
do not mean their feature integrations are already implemented.

## Manual commits

Review and commit from this client repository. Suggested Phase 1C message:

```text
feat: add responsive public and workspace navigation
```

Backend changes and the parent OpenSpec task tracker are outside this frontend
repository. Continue with Phase 1D only after reviewing this checkpoint.
