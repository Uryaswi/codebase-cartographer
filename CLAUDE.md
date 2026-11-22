# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Codebase Cartographer (`carto`) is a stdlib-only Python 3.12+ CLI that mines local
git history to surface hidden risk: hotspots (large, frequently changed files) and
change coupling (files that change together). Requirements live in `docs/PRD.md`
(features F1–F4); design notes in `docs/architecture.md`; feature plans go in
`docs/plans/`.

Implemented: F1 `carto summary`, F2 `carto hotspots`. Not yet implemented: F3
`carto coupling` (`analysis/coupling.py` and `CouplingResult` are specified in the
PRD/architecture docs but don't exist yet). F4 is out of scope.

## Commands

```bash
source .venv/bin/activate
pip install -e ".[dev]"                      # install with pytest + ruff

pytest -q                                    # all tests
pytest tests/unit/test_hotspots.py           # one file
pytest tests/unit/test_hotspots.py::test_name  # one test
pytest -k rename                             # by keyword

ruff check .                                 # lint (E, F, I, UP, B; line length 88)
ruff format .                                # format (CI runs `ruff format --check .`)

carto summary [--repo PATH]
carto hotspots [--repo PATH] [--top N] [--exclude GLOB ...] [--json]
python -m cartographer summary --repo .      # equivalent module entry point
```

CI (`.github/workflows/ci.yml`) runs lint, tests on Python 3.12/3.13 × Ubuntu/macOS,
a CLI smoke test against this repo, and a wheel build.

## Architecture

Data flow is a strict pipeline:

```
gitlog.load_commits (subprocess) -> parse_log -> list[Commit]
  -> analysis.* (pure)  -> report.* (table / JSON) -> stdout
```

- **`gitlog.py` is the only module allowed to call subprocess.** It runs
  `git log --no-merges --numstat --date=short --pretty=format:--%h--%ad--%aN` and
  parses it. Header lines start with `--`; numstat `-` (binary) counts as 0; renames
  (`old => new`, `dir/{old => new}/file`) are recorded under the NEW path. It also
  provides `repo_root()` — git log paths are relative to the repo top-level, not to
  `--repo`.
- **`analysis/` is pure**: `list[Commit]` (plus plain data) in, frozen result
  dataclasses out. No subprocess, file reads, or clock. When analysis needs
  filesystem data (e.g. hotspot file sizes), `cli.py` reads it and passes a
  `dict[str, int]` in. Files absent from that dict (deleted/renamed away) are skipped.
- **`cli.py` is thin**: argparse subcommands -> load commits -> call analysis ->
  call `report`. Git failures (`CalledProcessError`) become `error: ...` on stderr
  with exit code 1.
- **`models.py`** holds frozen dataclasses (`FileChange`, `Commit`, `HotspotResult`).
- **`report.py`** formats output: aligned tables (path left, numbers right) and JSON
  via `dataclasses.asdict`.

## Conventions

- No runtime dependencies — standard library only. No GitPython.
- Integer math for all scores/percentages (e.g. coupling degree is
  `(200 * shared) // (revs_a + revs_b)`), so tests can assert exact values.
- Result ordering must be deterministic: score/degree descending with path-based
  tie-breakers, as specified per feature in the PRD.
- Optional analysis parameters are keyword-only; type hints throughout.

## Tests

- `tests/unit/` — pure function tests, no git or filesystem. Parser tests use
  `tests/fixtures/sample_log.txt` (includes binary and rename cases).
- `tests/cli/` — end-to-end tests that build a real git repo in `tmp_path` using
  helpers in `tests/cli/gitrepo.py` (`git()`, `commit_files()` with fixed author and
  date), then call `cartographer.cli.main([...])` and inspect `capsys` output.
- Feature work follows the PR template: a plan in `docs/plans/`, and for F3 strict
  TDD with a failing-test (RED) commit before each implementation (GREEN) commit.
