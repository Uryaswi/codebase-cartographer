# Codebase Cartographer

Mine git history to find hidden risk: **hotspots** (large, frequently changed files)
and **change coupling** (files that keep changing together, ⚠ when across modules).
Standard library only; Python 3.12+.

**Project 3 links:** [Live app](https://codebase-cartographer-silk.vercel.app) ·
[Video demo](https://youtu.be/Dmld0JnBt-0) ·
[Blog post](https://dev.to/grace_meng_c689a47c7b547a/your-git-history-knows-where-the-bugs-are-building-codebase-cartographer-with-claude-code-2a57)

```bash
pip install -e ".[dev]"
carto summary   [--repo PATH]
carto hotspots  [--repo PATH] [--top N] [--exclude GLOB ...] [--json]
carto coupling  [--repo PATH] [--min-shared N] [--min-degree PCT]
                [--max-changeset N] [--exclude GLOB ...] [--json]
```

Example on `psf/requests` (excerpt):

```
$ carto coupling --repo requests --exclude "*.md" "*.rst" "docs/*" "debian/*" "requests/packages/*" --min-shared 5
FILE A                                 FILE B                           SHARED  DEGREE
src/requests/__init__.py               src/requests/help.py                  5     71%
Pipfile                                Pipfile.lock                         14     65%
pyproject.toml                         src/requests/__init__.py              7     56%  ⚠
```

Known limitation: history isn't followed across renames (`git log` without `--follow`),
so a moved file's earlier commits are counted under its old, now-deleted path.

## Web app: shared team dashboards (Project 3)

**Live:** https://codebase-cartographer-silk.vercel.app (sign in with GitHub)

1. Export a snapshot from any local repository:
   `carto export --repo path/to/repo --anonymize --exclude "*.lock" > snapshot.json`
2. Create a workspace (you become its Admin), add teammates by email, and create a project.
3. Upload `snapshot.json` (Admins only). Everyone in the workspace explores **Hotspots**,
   **Change coupling** and **Knowledge risk**, with thresholds in the URL (no re-upload).
4. Optional AI step: `npm run explain` (in `web/`) runs a Claude Agent SDK agent that opens
   the risky files and writes a Markdown risk report.

```mermaid
flowchart LR
  subgraph Local["Developer machine"]
    G[(git history)] --> CLI["carto CLI<br/>gitlog.py → analysis/*"]
    CLI -->|"carto export<br/>carto-export/1 JSON"| S[/snapshot.json/]
    S --> AG["explain-risks agent<br/>Claude Agent SDK<br/>Read/Grep/Glob only"]
    AG --> R[/risk-report.md/]
  end
  subgraph Vercel["Vercel (Next.js 16)"]
    UP["Upload server action<br/>requireRole → parseSnapshot"] --> DB[(Postgres<br/>Prisma)]
    DB --> PG["Dashboard pages<br/>lib/analysis (pure TS ports)"]
    AUTH["Auth.js<br/>GitHub OAuth"] --> UP
    AUTH --> PG
  end
  S -->|Admin uploads| UP
  U((Team members)) -->|sign in| AUTH
  PG -->|"hotspots · coupling · knowledge"| U
  subgraph CI["GitHub Actions on every PR"]
    T["lint · typecheck · Vitest ≥70% · Playwright"]
    SEC["Gitleaks · npm audit · CodeQL"]
    M["Stryker ≥70% mutation score"]
  end
```

Roles: **Admin** manages projects, members and uploads; **Member** views and explores.
Non-members get 404 on every workspace URL. Details: [web PRD](docs/web/PRD.md) ·
[web CLAUDE.md](web/CLAUDE.md) · [OWASP Top 10 map](docs/security/owasp-top10.md).

## Security: secrets detection

Gitleaks checks every commit for secrets, both locally and in CI:

```bash
brew install pre-commit   # or: pip install pre-commit
pre-commit install        # once per clone; runs Gitleaks on staged changes before each commit
```

CI (`.github/workflows/security.yml`) scans the full git history on every PR and push to `main`.
Rules are Gitleaks' defaults plus the allowlist in `.gitleaks.toml`. Never commit `.env` files.
Real secrets live only in Vercel and GitHub Actions secrets.

## Security: static analysis (SAST)

CodeQL (`security-extended` queries) scans TypeScript/JavaScript, Python and the GitHub Actions
workflows on every PR and push to `main`. Findings appear in the repository's **Security → Code
scanning** tab and as PR checks. The job fails when any finding has a CodeQL security-severity of
7.0 or higher (high or critical), using `.github/scripts/sarif-gate.mjs`.

## AI PR review

`.github/workflows/ai-review.yml` runs `anthropics/claude-code-action` on every non-draft PR from
this repository and posts one review comment in the C.L.E.A.R. format of
[`clear-reviewer`](.claude/agents/clear-reviewer.md). It needs the `ANTHROPIC_API_KEY` repo secret.
PRs from forks never get the secret (`pull_request` trigger) and are skipped, as are Dependabot PRs
(Dependabot runs get no Actions secrets). Each PR gets one comment, updated on every push. The reviewer can only
read the code, the linked issue and git history (`gh pr diff/view/checks/comment`, `gh issue view`,
`git log/diff`); it cannot push, commit or approve.
Threat note: the job runs on the PR's checkout, so project hooks in `.claude/` come from the PR.
Only collaborators with write access reach this path, and they could already change workflows.

Docs: [PRD](docs/PRD.md) · [Architecture](docs/architecture.md) ·
[Reflection](docs/REFLECTION.md) · [Annotated session log](docs/session-logs/annotated-session-log.md)

## Claude Code extensions (HW5)
- **Skill `/tdd-criterion`** ([SKILL.md](.claude/skills/tdd-criterion/SKILL.md),
  [v1](.claude/skills/tdd-criterion/versions/SKILL.v1.md),
  [v1 → v2 changelog](.claude/skills/tdd-criterion/CHANGELOG.md)): implements one PRD
  acceptance criterion or GitHub issue with strict RED → GREEN → REFACTOR.
  Usage: `/tdd-criterion F4 AC3` or `/tdd-criterion #24`.
- **GitHub MCP**: [setup and reproduction](docs/mcp-setup.md), with a token-free [`.mcp.json`](.mcp.json).
- Evidence: [v1 run (F4 AC1)](docs/session-logs/hw5-skill-v1-run-F4-AC1.txt) ·
  [v2 run (F4 AC2)](docs/session-logs/hw5-F4-AC2.txt) ·
  [MCP demo transcript](docs/session-logs/hw5-mcp-demo-F4-AC2.md) ·
  [Retrospective](docs/HW5_RETROSPECTIVE.md)

## Claude Code workflow (Project 3)

| Area | What | Evidence |
|---|---|---|
| Hooks | PreToolUse blocks `.env*`, migrations and lockfiles; PostToolUse runs ruff/Prettier/ESLint on every edit; Stop runs the tests | [`.claude/hooks/`](.claude/hooks) · [session log](docs/session-logs/p3-79-80-hooks.txt) |
| Agents | `security-reviewer` (OWASP 2025) and `clear-reviewer` (C.L.E.A.R.) review every PR as separate sessions | [`.claude/agents/`](.claude/agents) · comments on fork PRs #2, #3, #7, #9, #10 |
| Skills | `/tdd-criterion` (v1 → v2, HW5) and `/create-pr` (v1 → v2 from two real runs) | [create-pr changelog](.claude/skills/create-pr/CHANGELOG.md) · [run 1](docs/session-logs/p3-create-pr-v1-run1.txt) · [run 2](docs/session-logs/p3-create-pr-v2-run2.txt) |
| Strict TDD | RED → GREEN → REFACTOR commits for auth, C1, W1–W5, W9 | [session logs](docs/session-logs/) |
| Worktrees | ≥2 features built in parallel worktrees | [worktrees.md](docs/claude-code/worktrees.md) |
| Auto-memory | Decisions and corrections remembered across context resets | [memory.md](docs/claude-code/memory.md) |
| Agent SDK (bonus) | `explain-risks` agent with a least-privilege tool guard | [run log](docs/session-logs/p3-W8-explain-agent.txt) · [report](docs/session-logs/p3-W8-explain-agent-report-run1.md) |
| Property tests (bonus) | 14 fast-check properties on analyses, parsing and globs | [`web/tests/property/`](web/tests/property) |
| Mutation testing (bonus) | Stryker 85.65% → 89.96%; found a URL-triggerable crash | [log](docs/session-logs/p3-bonus-stryker-fastcheck.txt) |

Process: [sprint 1](docs/sprints/sprint-1.md) · [sprint 2](docs/sprints/sprint-2.md) ·
[standups](docs/standups/) · [PR template](.github/pull_request_template.md)

Team: Uryaswi Bhowmick (CLI F1–F4, HW4/HW5, Project 3 product issue plan) and Grace Meng
(Project 3 web app, CI/CD and security, Claude Code workflow).
