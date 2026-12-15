# Codebase Cartographer

Mine git history to find hidden risk: **hotspots** (large, frequently changed files)
and **change coupling** (files that keep changing together, ⚠ when across modules).
Standard library only; Python 3.12+.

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
