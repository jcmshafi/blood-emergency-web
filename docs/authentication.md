# Phase 2D: login and registration

`/login` and `/register` are App Router Server Component pages that render the
client form island in the shared auth shell. The auth pages publish route
metadata and sanitize `returnTo` before passing it to the form.

The forms use React Hook Form with Zod schemas aligned to Express: valid email,
nonempty login password, registration name of at least two characters, and
registration password of at least six characters. Registration exposes only
DONOR and RECIPIENT; ADMIN accounts are provisioned separately. Donors may
optionally provide a blood group and phone number. Confirmation is a frontend
consistency check and is not sent to the API.

Submissions use the allowlisted same-origin `/api/auth/login` and
`/api/auth/register` handlers. Those handlers keep access and refresh tokens in
HTTP-only cookies and return the validated safe-user DTO. Backend field errors
are attached to the matching controls; credential, duplicate-email, rate-limit,
and service errors remain visible at form level. Inputs stay mounted after
failure, pending submissions disable the submit button, and a successful
session uses a full navigation to a safe return target or the user's verified
role overview.

Demo actions call the frontend's `/api/auth/demo` route, which reads the optional
server-side `DEMO_*` overrides (or the documented seed credentials), then uses
the existing Express `POST /api/v1/auth/login`. Verify the live development
accounts with `DEMO_CHECK_ORIGIN=http://localhost:3000 npm run check:demo-logins`.
The checker reports each role and cookie result without printing credentials or
tokens. It does not claim that the seeded accounts are deployed.

`npm run test:session` exercises the form flows using a test-only HTTP backend:
successful donor and recipient registration, an invalid login, duplicate
email, role selection restrictions, and return navigation. The server handler
test also posts an ADMIN role directly and verifies that validation rejects it
before forwarding. This controlled integration suite does not claim that any
particular production backend or database has been tested; Phase 2E/2.9 covers
the live backend check.

Suggested manual commit: `feat: add validated login and registration forms`.
