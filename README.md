# Blood Donation & Emergency Assistance - Frontend

Next.js App Router frontend for the existing blood-donation API. Phase 1
establishes project structure, reusable UI, responsive navigation and recovery.
Phases 2A–2E add validated API adapters, identity-scoped Query infrastructure,
secure session handlers, bounded refresh recovery, verified role workspaces,
login/registration, and server-mediated demo logins. The home page contains a
product introduction; later phases add the feature API workflows.

## Local development

Use Node.js 24 LTS and npm (this repository tracks package-lock.json).
Run from this client directory:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Set `API_BASE_URL` to the Express `/api/v1` base
and `APP_ORIGIN` to the exact frontend origin for authentication. Demo login
uses the backend seed credentials by default; set the server-only `DEMO_*`
overrides described in [session lifecycle](docs/sessions.md) when the target
database differs. The existing Google-font setup requires network access
during builds.

## Checks

Run these sequentially:

```sh
npm run lint
npm run typecheck
npm run build
npm run test:api
npm run test:ui
npm run test:session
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
See [session lifecycle](docs/sessions.md) for APP_ORIGIN, cookie handling,
refresh/logout behavior and session integration tests.
Use `npm run check:demo-logins` against a running development stack to verify
the three demo accounts and HTTP-only session cookies.
See [role access](docs/role-access.md) for Proxy checks, server verification,
workspace authorization and role navigation.

Installed foundations: Tailwind CSS, Radix/shadcn tooling dependencies, TanStack
Query, Zustand, React Hook Form, Zod, Sonner, and Lucide. Installed dependencies
do not mean their feature integrations are already implemented.

## Manual commits

Review and commit from this client repository. Suggested Phase 2C message:

```text
feat: add role guards and role-based sidebar
```

Backend changes and the parent OpenSpec task tracker are outside this frontend
repository. Continue with Phase 2D only after reviewing this checkpoint.
