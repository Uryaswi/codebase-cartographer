# Codebase Cartographer: web app

Team dashboards for `carto export` snapshots: hotspots, change coupling and knowledge risk,
with workspace roles (Admin, Member).

## Setup

```bash
cd web
nvm use            # Node 24.15+
npm install        # also generates the Prisma client
cp .env.example .env
```

Start a local Postgres, for example with `npx prisma dev` (prints a `DATABASE_URL`) or Docker,
put its URL in `.env`, then apply the migrations:

```bash
npm run db:migrate
npm run dev        # http://localhost:3000
```

## Checks

| Command                | What it runs                                                |
| ---------------------- | ----------------------------------------------------------- |
| `npm run lint`         | ESLint (Next.js + TypeScript rules)                         |
| `npm run format:check` | Prettier                                                    |
| `npm run typecheck`    | `tsc --noEmit`                                              |
| `npm test`             | Vitest unit tests, coverage threshold 70%                   |
| `npm run e2e`          | Playwright E2E (run `npx playwright install chromium` once) |

CI runs the same checks on every pull request (`.github/workflows/web.yml`). The coverage
table appears in the job summary, and a failed E2E run uploads the Playwright report as an
artifact.

## Data model

`User`, `Workspace`, `Membership` (role per workspace), `Project`, `Snapshot` (validated
`carto-export/1` payload), `Ownership` (one owner per file per project) and `Note` (plain
text, at most 2,000 characters). See `prisma/schema.prisma`.
