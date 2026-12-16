# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Codebase Cartographer

CLI tool that mines git history to find hidden risk in a codebase: hotspots
(large, frequently changed files) and change coupling (files that always change
together, especially across modules).

Product requirements and acceptance criteria: @docs/PRD.md
Architecture, data model, and git log format: @docs/architecture.md
Feature plans live in `docs/plans/`.

## Tech stack
- Python 3.12+, standard library only at runtime (argparse, subprocess,
  dataclasses, fnmatch, json)
- Dev: pytest, ruff
- Install: `source .venv/bin/activate && pip install -e ".[dev]"`
- Run: `python -m cartographer <command>` or `carto <command>`

## Commands
- Tests: `pytest -q`
- Single test file: `pytest -q tests/unit/test_coupling.py`
- Single test: `pytest -q tests/unit/test_hotspots.py::<test_name>`, or `pytest -k <keyword>`
- Lint: `ruff check .`   Format: `ruff format .` (CI runs `ruff format --check .`)
- CLI: `carto summary [--repo PATH]`,
  `carto hotspots [--repo PATH] [--top N] [--exclude GLOB ...] [--json]`,
  `carto coupling [--repo PATH] [--min-shared N] [--min-degree PCT] [--max-changeset N] [--exclude GLOB ...] [--json]`,
  `carto knowledge [--repo PATH] [--min-share PCT] [--min-revs N] [--exclude GLOB ...] [--json]` (F4),
  `carto export [--repo PATH] [--exclude GLOB ...] [--anonymize] > snapshot.json` (C1: carto-export/1
  JSON for the web app; pure builder in `cartographer/analysis/export.py`)
- CI (`.github/workflows/ci.yml`): lint, tests on Python 3.12/3.13 × Ubuntu/macOS,
  CLI smoke test on this repo, wheel build.
- AI review (`.github/workflows/ai-review.yml`): claude-code-action posts one C.L.E.A.R.
  comment per same-repo PR (needs the `ANTHROPIC_API_KEY` repo secret).

## Architecture decisions
- Analysis code in `cartographer/analysis/` is PURE: `list[Commit]` in,
  results out. No subprocess, no file I/O, no clock inside analysis.
- `cartographer/gitlog.py` is the ONLY module allowed to call git/subprocess.
  Renames are recorded under the NEW path, binary numstat `-` counts as 0, and
  git log paths are relative to `gitlog.repo_root()`, not to `--repo`.
- `cli.py` is thin: parse args -> load commits -> call analysis -> format.
  When analysis needs filesystem data (hotspot file sizes), the CLI reads it and
  passes a `dict[str, int]` in. Git failures become `error: ...` on stderr, exit 1.
- Models are frozen dataclasses in `cartographer/models.py`.
- Output formatting (tables, JSON via `dataclasses.asdict`) lives in `report.py`.
- Integer math for scores and percentages (see PRD formulas).
- Results are sorted deterministically, with path-based tie-breakers.

## Coding conventions
- Type hints on every function signature.
- Functions under ~30 lines; extract helpers instead of nesting.
- Keyword-only arguments for options (`def f(commits, *, min_shared=3)`).
- No print() outside `cli.py` / `report.py`.
- Conventional Commits: `feat:`, `test:`, `refactor:`, `docs:`, `chore:`, `fix:`.

## Testing strategy
- Unit tests for pure functions in `tests/unit/`, built from hand-made
  `Commit` objects (use a small helper like `make_commit("a.py", "b.py")`).
- CLI tests in `tests/cli/` create a real temp git repo in `tmp_path` using
  `git()` and `commit_files()` from `tests/cli/gitrepo.py`, then call
  `cartographer.cli.main([...])` and read `capsys`.
- Parser tests use text fixtures in `tests/fixtures/`.
- Change coupling (PRD F3) and knowledge risk (PRD F4) are built with STRICT TDD, one acceptance
  criterion at a time:
  1. RED: write failing tests only, run them, show the failure, commit
     `test(coupling): RED - <criterion>`
  2. GREEN: minimum code to pass, commit `feat(coupling): GREEN - <criterion>`
  3. REFACTOR: improve without behavior change, tests stay green, commit
     `refactor(coupling): <what changed>`

## Claude Code hooks (`.claude/settings.json`, scripts in `.claude/hooks/`)
- PreToolUse `protect_files.py`: blocks Read/Edit/Write/Grep of `.env*` at any depth and
  any case (not `.env.example`), edits to existing `prisma/migrations/**`, and lockfile
  edits. Fails closed: malformed input blocks.
- PostToolUse `format_lint.py`: after every Edit/Write, `ruff check --fix` + `ruff format`
  on `.py`; Prettier + `eslint --fix` on `web/` TS/JS. Unfixable problems exit 2 back to Claude.
- Stop `run_tests.py`: runs `npm test` (web changes) and `pytest -q` (Python changes) on
  uncommitted work; failures block Claude from finishing.
- Hooks are stdlib Python; tests in `tests/hooks/`. They need `.venv` (ruff, pytest) and
  `web/node_modules`; missing tools are skipped with a notice. Timeouts block.

## Security: OWASP Top 10 (2025)
Risk-to-control mapping with status: @docs/security/owasp-top10.md (the
`security-reviewer` agent checks every diff against it).
- A01 Broken Access Control: web server actions call `requireRole()`; non-members get 404.
- A03 Supply chain: stdlib-only Python runtime, `npm audit` gate, Dependabot, lockfiles.
- A04 Cryptographic failures: no secrets in code; Gitleaks pre-commit + CI; hooks block `.env*`.
- A05 Injection: `subprocess` with argument lists only (never `shell=True`, only in
  `gitlog.py`); Prisma queries; uploaded snapshots validated by `parseSnapshot()`.
- A06 Insecure design: snapshot size/shape limits before any DB write.
- A10 Exceptional conditions: git failures become `error: ...` + exit 1; auth fails closed.
- Before every PR: run the `security-reviewer` agent and resolve its findings.

## Do
- Run `pytest -q` after every change and report the result.
- Read the relevant acceptance criterion in docs/PRD.md before writing tests.
- Ask before adding any new dependency.
- Keep commits small: one logical change each.

## Don't
- Don't write implementation code when asked for tests only (RED step).
- Don't modify or delete existing tests to make them pass unless I say so.
- Don't add GitPython or other runtime dependencies.
- Don't call subprocess or open files inside `cartographer/analysis/`.
- Don't push to a remote, and don't read .env files.
- Don't commit unless I ask you to commit.
