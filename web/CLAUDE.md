# CLAUDE.md: web app

Next.js app that turns `carto export` snapshots into shared team dashboards.
Applies inside `web/`. The Python CLI rules in the root `CLAUDE.md` still apply to
`cartographer/`.

Next.js agent rules (this Next.js version differs from training data): @AGENTS.md

## Stack

- Next.js 16 App Router, React 19, TypeScript `strict`, Tailwind CSS 4
- PostgreSQL via Prisma 7 with the `@prisma/adapter-pg` driver adapter. The client is generated
  to `src/generated/prisma` (gitignored; `postinstall` runs `prisma generate`)
- Vitest + Testing Library (jsdom), Playwright (chromium), ESLint + Prettier
- Node 24.15+ (`.nvmrc`)

## Commands (run from `web/`)

- `npm run lint` / `npm run format:check` / `npm run typecheck` (runs `next typegen` first, for
  `PageProps<"/route">` types)
- `npm test`: Vitest with v8 coverage of `src/lib` and `src/components`; fails under 70%
  lines/branches/functions/statements. Routes and Auth.js wiring are covered by Playwright
- `npm run e2e`: Playwright; starts `next dev` locally, or `build && start` when `CI` is set.
  `E2E_BASE_URL=<url>` runs against a deployed preview instead
- `npm run test:mutation`: Stryker on `src/lib/analysis`, `src/lib/snapshot`, `src/lib/auth/policy.ts`;
  fails under a 70% mutation score (also `.github/workflows/mutation.yml`)
- `npm run explain -- --snapshot snapshot.json --repo ..`: Claude Agent SDK risk-report agent (local/CI only;
  the SDK binary is too big for a Vercel function). Needs `ANTHROPIC_API_KEY` or a local Claude Code login
- `npm run db:migrate` (dev) / `npm run db:deploy` (CI, Vercel)
- CI: `.github/workflows/web.yml` runs on every PR and push to main: lint + Prettier,
  `npm audit --audit-level=high`, typecheck, Vitest with coverage (Postgres service, migrations applied), then Playwright E2E
  against a production build. Any failing step fails the workflow

## Layout

- `src/app/`: routes. Keep pages thin: load data, call `src/lib`, render
- `src/lib/`: logic. Analysis and validation modules are PURE (no DB, no fetch, no clock)
  so they can be unit-tested and mutation-tested
- `src/lib/analysis/`: pure TS ports of hotspots, coupling, knowledge (same formulas and ordering as the CLI)
- `src/lib/snapshot/parse.ts`: `parseSnapshot()` validates `carto-export/1` (size, shape, safe paths)
- `src/lib/auth/policy.ts`: `can(role, action)`, `authorize()`, `leavesNoAdmin()`
- `src/lib/explain/`: pure briefing and tool guard for the explain-risks agent (`scripts/explain-risks.ts`)
- `src/server/`: `server-only` code. `access.ts` has `requireRole()`/`requireRoleOr404()`; `actions/` has server actions
- `src/lib/db.ts`: the only Prisma client; import `db` from here
- `prisma/schema.prisma`: data model; every change needs a migration in `prisma/migrations/`
- `tests/unit/`: Vitest tests; `tests/property/`: fast-check properties; `e2e/`: Playwright specs

## Auth (#76)

- Auth.js v5, GitHub provider, JWT sessions, Prisma adapter (creates `User` + `Account`)
- `src/auth.config.ts`: shared config without the adapter (safe for the proxy);
  `src/auth.ts`: full config exporting `auth`, `signIn`, `signOut`, `handlers`
- `src/proxy.ts` (Next 16's renamed middleware) redirects anonymous `/w` and `/w/*` requests to
  `/signin?callbackUrl=...`; rules live in `src/lib/auth/routes.ts`
- Server code calls `requireUser()` from `src/lib/auth/session.ts` FIRST; it throws
  `UnauthenticatedError` before any DB access. Callback URLs go through `safeCallbackUrl()`
- With `cacheComponents`, anything that reads the session or `searchParams` sits inside `<Suspense>`

## Dependencies

- Dependabot opens weekly grouped PRs for `web/` (npm). CI fails on high or critical advisories
- `package.json` `overrides` pins `effect` to `^3.22.6` (GHSA-7589-6fvf-x4pw, a ReDoS pulled in by
  `prisma` → `@prisma/config`). Remove it once Prisma ships a patched `@prisma/config`

## Security: OWASP Top 10 (2025)

Full mapping of risks to controls: @../docs/security/owasp-top10.md

- A01 Broken Access Control: `requireUser()` first, then workspace role from the DB
- A03 Supply chain: `npm audit` gate, Dependabot, committed lockfile
- A05 Injection: Prisma queries only (no `$queryRawUnsafe`), validate uploads, no
  `dangerouslySetInnerHTML`
- A07 Authentication: Auth.js + `safeCallbackUrl()` against open redirects
- Before every PR: run the `security-reviewer` agent on the diff and resolve its findings

## Conventions

- Authorization is checked server-side in every server action (W5 `requireRole()`)
- Validate all external input (uploaded snapshots, form fields) at the boundary
- Never use `dangerouslySetInnerHTML`; user notes render as plain text
- Secrets only in env vars (`.env` locally, Vercel env in deploys); see `.env.example`
- Conventional Commits; strict TDD (RED → GREEN → REFACTOR commits) for issues marked TDD
