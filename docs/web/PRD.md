# Codebase Cartographer Web: Product Requirements

The CLI ([../PRD.md](../PRD.md)) finds hidden risk in one developer's terminal. The web app
turns `carto export` snapshots into **shared team dashboards**. A team uploads a snapshot once,
and everyone in the workspace can explore hotspots, change coupling and knowledge risk with
their own thresholds.

Deployed: https://codebase-cartographer-silk.vercel.app

## Users and roles

| Role | Can |
|---|---|
| **Admin** | everything a Member can, plus: create projects, upload or delete snapshots, add, remove and re-role members, edit settings |
| **Member** | view dashboards, change thresholds, compare snapshots, claim files, write notes, ask for an AI explanation |
| Not a member | nothing; every workspace URL answers **404**, so a workspace's existence is not revealed |

Any signed-in user can create a workspace and becomes its first Admin. A workspace always keeps
at least one Admin.

## Features

| ID | Feature | Status |
|---|---|---|
| C1 | `carto export [--anonymize] [--exclude GLOB]` prints a `carto-export/1` JSON snapshot | Done (fork PR #4) |
| W0 | Next.js scaffold, GitHub sign-in (Auth.js), protected `/w` routes | Done (#99, #100) |
| W1 | Snapshot upload: validated before any write, field-specific errors, safe paths, 5 MB / 50k-commit limits | Done (fork PRs #6, #7) |
| W2–W4 | TypeScript ports of hotspots, coupling and knowledge risk, with the same formulas and ordering as the CLI | Done (fork PR #5) |
| W5 | Roles: `can(role, action)`, `requireRole()` before every read and write, last-Admin protection | Done (fork PRs #6, #7) |
| W6 | Compare two snapshots | **Cut** (solo finish, see sprint 2) |
| W7 | File ownership and notes | **Cut** |
| W8 | "Explain this risk" with Claude (bonus) | Done as a Claude Agent SDK agent (fork PR #10) |
| W9 | Workspace → project → dashboard tabs, URL threshold controls, accessibility, empty states | Done (fork PR #7) |

### Formulas (identical to the CLI)
- `score(f) = revisions(f) × size(f)`
- `degree(a, b) = (200 × shared) // (revs(a) + revs(b))`; `cross_module` when the top-level
  directories differ
- `share(f) = (100 × top_commits) // revs`

### Snapshot format `carto-export/1`
```json
{"schema": "carto-export/1", "generated_at": "2026-12-15",
 "commits": [{"hash": "a1b2c3d", "date": "2026-12-01", "author": "author-1",
              "changes": [{"path": "src/app.py", "added": 12, "deleted": 3}]}],
 "sizes": {"src/app.py": 120}}
```

## Non-functional requirements
- Analysis and validation code is **pure** (`web/src/lib/`): no DB, network or clock. This
  makes it unit-, property- and mutation-testable.
- Coverage ≥ 70% (CI gate). Mutation score ≥ 70% on pure modules (Stryker gate).
- Accessible: keyboard reachable, labelled inputs, tables with captions and scoped headers, and
  risk not shown by colour alone.
- Thresholds live in the URL, so changing them never needs a re-upload, and a view can be shared
  as a link.

## Definition of Done

A change is done when **all** of the following hold:

**Quality**
- [ ] Acceptance criterion covered by tests, including edge cases (empty, single item, ties,
      threshold boundaries). For TDD items the RED commit comes before the GREEN commit.
- [ ] `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm test` pass; coverage
      ≥ 70%; Python: `pytest -q`, `ruff check .`, `ruff format --check .`
- [ ] PR follows the template: AI disclosure, C.L.E.A.R. review, preview deploy checked

**Security acceptance criteria**
- [ ] **Input validation:** all external input (uploaded snapshots, form fields, URL search
      params) is validated at the boundary. Invalid input gets a clear error, never a crash.
- [ ] **Server-side authorization:** every server action and data loader calls `requireRole()`
      before touching the database. Non-members get 404, and Members get "forbidden" for Admin
      actions.
- [ ] **No secrets in code:** secrets live only in Vercel and GitHub Actions secrets. Gitleaks
      is clean, both pre-commit and in CI on the full history.
- [ ] **No dangerous sinks:** no `dangerouslySetInnerHTML`, no raw SQL from user input, no
      `eval`.
- [ ] **`security-reviewer` agent run** on the diff; CRITICAL/HIGH findings fixed, others fixed or
      justified in the PR.
- [ ] **Dependencies:** `npm audit --audit-level=high` clean; CodeQL has no high or critical
      findings.
- [ ] OWASP map ([../security/owasp-top10.md](../security/owasp-top10.md)) updated when a
      control lands.
