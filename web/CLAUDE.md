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

- `npm run lint` / `npm run format:check` / `npm run typecheck`
- `npm test`: Vitest with v8 coverage; fails under 70% lines/branches/functions/statements
- `npm run e2e`: Playwright; starts `next dev` locally, or `build && start` when `CI` is set.
  `E2E_BASE_URL=<url>` runs against a deployed preview instead
- `npm run db:migrate` (dev) / `npm run db:deploy` (CI, Vercel)

## Layout

- `src/app/`: routes. Keep pages thin: load data, call `src/lib`, render
- `src/lib/`: logic. Analysis and validation modules are PURE (no DB, no fetch, no clock)
  so they can be unit-tested and mutation-tested
- `src/lib/db.ts`: the only Prisma client; import `db` from here
- `prisma/schema.prisma`: data model; every change needs a migration in `prisma/migrations/`
- `tests/unit/`: Vitest tests; `e2e/`: Playwright specs

## Conventions

- Authorization is checked server-side in every server action (W5 `requireRole()`)
- Validate all external input (uploaded snapshots, form fields) at the boundary
- Never use `dangerouslySetInnerHTML`; user notes render as plain text
- Secrets only in env vars (`.env` locally, Vercel env in deploys); see `.env.example`
- Conventional Commits; strict TDD (RED → GREEN → REFACTOR commits) for issues marked TDD
