# Session log: F4 AC3–AC5 (knowledge risk), built with /tdd-criterion v3

Branch `feat/f4-knowledge`, cut from `origin/main` at `f71d1bd`, in a separate worktree.
Issues: #24 (AC3), #25 (AC4), #26 (AC5).

## /tdd-criterion v3 — F4 AC3 — RED

Criterion (docs/PRD.md F4):
> **AC3 — Thresholds and ordering.** Only files with `revs >= min_revs` (default 3) AND
> `share >= min_share` (default 80) are returned, sorted by share desc, then revs desc, then
> path asc.

Added 7 tests to `tests/unit/test_knowledge.py`:
- edge cases: empty history; a single file
- threshold boundaries: `min_revs` at the limit (3) and one below it (2); `min_share` at the
  limit (75) and one past it (76)
- both thresholds together; the defaults (`3` / `80`, including share exactly 80)
- ordering with all three tie-breakers, with the input in reverse of the expected order

Earlier AC1/AC2 tests already pass permissive options (`min_revs=1, min_share=0`), so they
don't depend on the new defaults.

```
$ pytest -q
FAILED tests/unit/test_knowledge.py::test_min_revs_boundary_keeps_file_at_limit_and_drops_one_below
FAILED tests/unit/test_knowledge.py::test_min_share_boundary_keeps_file_at_limit_and_drops_one_past
FAILED tests/unit/test_knowledge.py::test_both_thresholds_must_hold - AssertionError
FAILED tests/unit/test_knowledge.py::test_defaults_are_min_revs_3_and_min_share_80
FAILED tests/unit/test_knowledge.py::test_results_sorted_by_share_desc_then_revs_desc_then_path_asc
5 failed, 117 passed
```
All 5 fail on assertions. The empty and single-file tests pass already: they pin down the
edges, and no behavior has to change for them.

## /tdd-criterion v3 — F4 AC3 — GREEN

`analyze_knowledge` keeps results with `revs >= min_revs and share >= min_share` and sorts
them by `(-share, -revs, path)`.

```
$ pytest -q
122 passed
$ ruff check .
All checks passed!
$ ruff format --check .
46 files already formatted
```

## /tdd-criterion v3 — F4 AC3 — REFACTOR

Replaced the inline lambda with a named, typed sort key `_riskiest_first`, matching
`_strongest_first` in `coupling.py`. Renamed `kept` to `silos`. Tests untouched.

```
$ pytest -q
122 passed
$ ruff check .   -> All checks passed!
$ ruff format --check .   -> 46 files already formatted
```

## /tdd-criterion v3 — F4 AC4 — RED

Criterion (docs/PRD.md F4):
> **AC4 — Exclusions.** Files matching any `exclude` glob are ignored.

Added 6 tests: one glob (`*.lock`); any of several globs (`*.lock`, `docs/*`); no globs;
a glob matching nothing; excluding one file leaves another file's revs, authors and share
unchanged; a history of only excluded files gives no results.

So the tests fail on assertions instead of a `TypeError`, the RED commit adds only the
interface: a keyword-only `exclude: Sequence[str] = ()` parameter with no logic.

```
$ pytest -q
FAILED tests/unit/test_knowledge.py::test_files_matching_an_exclude_glob_are_ignored
FAILED tests/unit/test_knowledge.py::test_a_file_matching_any_of_several_globs_is_ignored
FAILED tests/unit/test_knowledge.py::test_history_of_only_excluded_files_returns_no_results
3 failed, 125 passed
```
The other three AC4 tests pass already: they pin down cases that need no new behavior.

## /tdd-criterion v3 — F4 AC4 — GREEN

`_commits_per_author` skips paths where `is_excluded(path, exclude)` is true. It uses the
shared `cartographer/analysis/globs.py` helper, the same fnmatch rule as hotspots and
coupling.

```
$ pytest -q   -> 128 passed
$ ruff check .   -> All checks passed!
$ ruff format --check .   -> 46 files already formatted
```

## /tdd-criterion v3 — F4 AC4 — REFACTOR

Skipped. The change is a single guard that reuses the shared helper, and the functions are
already small and typed. Nothing is worth changing without inventing structure.

## F4 AC5 — `carto knowledge` (CLI, not TDD-critical)

Criterion:
> **AC5 (CLI, not TDD-critical).** `carto knowledge [--repo PATH] [--min-share PCT]
> [--min-revs N] [--exclude GLOB ...] [--json]` prints a table (PATH, REVS, AUTHORS, TOP
> AUTHOR, SHARE) or a JSON array.

Like F3 AC7, this is a single `feat(cli)` commit. The CLI tests were still written first, in
`tests/cli/test_knowledge.py` against a real temp git repo, and failed before the command
existed:
```
carto: error: argument command: invalid choice: 'knowledge' (choose from summary, hotspots, coupling, export)
```
The tests cover the default-threshold table (including the share-exactly-80 row and the
path tie-break), JSON fields, `--min-share`, `--min-revs`, `--exclude`, the empty message,
and rejection of `--min-share 101`, `--min-share -1` and `--min-revs 0`.

Implementation: `cli.py` adds the `knowledge` subparser (reusing `_percent` and
`_positive_int`) and a thin `_run_knowledge`. `report.py` adds `format_knowledge_table`
(path and author left-aligned, numbers right-aligned, share shown as `NN%`) and
`format_knowledge_json` (via `dataclasses.asdict`).

```
$ pytest -q   -> 135 passed
$ ruff check .   -> All checks passed!
$ ruff format --check .   -> 47 files already formatted
$ python -m cartographer knowledge --repo . --min-revs 2 | head -3
PATH                                              REVS  AUTHORS  TOP AUTHOR        SHARE
docs/session-logs/part3-tdd-test-runs.txt           12        1  Uryaswi Bhowmick   100%
docs/session-logs/p3-C1-export.txt                  10        1  shanmeng           100%
```
README and the PRD's Interface block now list `carto knowledge`.
