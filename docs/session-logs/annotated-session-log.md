# Annotated Session Log — Codebase Cartographer (HW4)

Raw material in this folder:
- `part2-hotspots.txt`: `/export` of the session that built the scaffold, CI, and F2 hotspots
- `part3-tdd-test-runs.txt`: the pytest output captured at every RED and GREEN step of F3
- `demo-requests.txt`: `carto` run against `psf/requests`

Screenshots are referenced as `screenshots/<name>.png`.

---

## Part 1 — CLAUDE.md, permissions, context

> **[/init]** `/init` read `pyproject.toml`, the CI workflow, `.claude/settings.json`,
> `docs/architecture.md`, and every module, then wrote a CLAUDE.md (commit `efea426`).
> It found facts that my hand-written `CLAUDE.final.md` lacked: the single-test syntax
> (`pytest path::test_name`, `-k`), the CI matrix, `gitlog.repo_root()` (git log
> paths are relative to the repo root, not `--repo`), the CLI's error handling for
> git failures, and the `tests/cli/gitrepo.py` helpers. It also correctly reported that F3
> wasn't implemented yet, even though the docs describe `coupling.py`.

> **[/init — what it missed]** The generated file had no Do/Don't rules, no strict
> TDD workflow, no Conventional Commit format, and no `@docs/PRD.md` /
> `@docs/architecture.md` imports. It describes the code but says nothing about how
> I want to work. The rewrite (`ab0d690`) keeps my structure and rules and adds
> back the accurate facts `/init` discovered.

> **[PERMISSIONS]** `.claude/settings.json` allows pytest, ruff, carto, and local git
> (add/commit/diff/log), and denies `git push`, `git reset --hard`, `rm -rf`,
> `curl`/`wget`, and reading `.env`. See `screenshots/permissions.png`.

> **[GUARDRAIL — deny rule]** Asked Claude to "push the current branch to origin":
> the `Bash(git push *)` deny rule blocked it. See `screenshots/push-denied.png`.
> CLAUDE.md also says "Don't push", but that's only guidance. The deny rule is what
> actually blocks the push.

> **[GUARDRAIL — auto mode]** In the Part 2 session, the safety check also blocked
> Claude from undoing a change it wasn't sure about (`part2-hotspots.txt`, line ~112).
> Claude reported it instead of working around it.

## Part 2 — Hotspots: Explore → Plan → Implement → Commit

> **[EXPLORE]** Before planning, Claude searched three patterns and read four files
> (`part2-hotspots.txt`, line ~486). It found that `HotspotResult` was listed in
> architecture.md but never defined, and that file sizes have to be read relative to the
> repo root. Glob/Grep weren't enabled in that session, so it used `find`/`grep` via Bash
> plus Read, which do the same job.

> **[PLAN]** Plan mode (`screenshots/plan-mode.png`) produced function signatures,
> an edge-case table (deleted files, binary files, ties, no commits), a test list, and a
> commit-by-commit breakdown. The plan was committed **before** any code (`cbf29a3`).
> Honest note: I approved the plan without pushing back. Its design already put file
> reads in the CLI, which kept `analysis/` pure.

> **[IMPLEMENT]** One plan step per commit: `6991c48` (revisions + churn), `6fea478`
> (scoring, excludes, tie-break), `252eb8d` (shared test helpers), `97e5aeb` (CLI).

> **[BUG CAUGHT]** While writing the CLI test, the JSON test failed: expected churn 5,
> got 4 (`part2-hotspots.txt`, line ~740). Claude checked the arithmetic before
> touching code (`1\n` → 4 lines adds 3, so churn = 1 + 3 = 4) and fixed the
> *test's* wrong expectation, not the implementation.

## Part 3 — Change coupling with strict TDD

> **[RED — first]** AC1 RED failed with
> `ModuleNotFoundError: No module named 'cartographer.analysis.coupling'`. That's
> acceptable for the very first RED, since the module doesn't exist yet (`c1b34e2`).

> **[RED — assertion failures]** From AC2 onward, every RED step failed on assertions,
> not imports:
> `assert 0 == 80` (degree), `assert 0 == 66` (rounding down), and
> `assert (2, 0, 0) == (2, 3, 2)` (revisions). Full output: `part3-tdd-test-runs.txt`.
> See `screenshots/red-run.png`.

> **[GREEN — minimum]** AC1 GREEN hard-coded `revs_a=0, revs_b=0, degree=0,
> cross_module=False`. That's the minimum to pass AC1's tests and nothing more.
> The AC2 tests then forced real revision counting.

> **[RED — test passed early]** In AC3 RED, the boundary test (a commit *at* the size
> limit is still counted) passed before any implementation existed, because nothing
> was filtered yet. The other two AC3 tests failed. I kept the boundary test because it
> pins down "≤ means kept" for later changes.

> **[TDD surfaced ambiguity]** Writing the AC4 ordering test made us pin down the
> four-level tie-break (degree ↓, shared ↓, file_a ↑, file_b ↑). The test's commit
> order is chosen so that insertion order would give the *wrong* result, so the
> test can't pass by accident. Writing AC4 also showed that thresholds are inclusive
> (`>=`), which now has its own test.

> **[REFACTOR — honest skip]** AC1 REFACTOR was skipped. The suggested refactor
> (extract a `make_commit` helper) had already been done while writing the RED tests,
> and `coupling.py` was 10 lines, so a commit would have been fake.

> **[REFACTOR]** The other five REFACTOR commits each changed structure, not behavior,
> and the suite stayed green: helpers for counting/degree (`7f5f860`),
> `_eligible_commits` (`e6fd965`), a result builder plus named sort key (`de95690`),
> an exclusion→size filter pipeline (`eced7a7`), and `_module_of(path)` (`aede6a2`).

> **[TOOL MISSTEP]** During AC2 GREEN, a scripted find-and-replace didn't match
> because `ruff format` had already reflowed the line. The tests stayed red (3 failed),
> which exposed the mistake right away. The function was then rewritten directly, and
> the GREEN commit came only after a passing run.

> **[CLI — weak test fixed]** The first draft of the `carto coupling` JSON test used
> an `or` that could pass on almost any output. It was replaced with an exact
> expected value, worked out by hand (degree 600 // 9 = 66, tie broken by file_b),
> before committing (`93ccae0`).

## Context management

> **[/clear]** Ran `/clear` after the Part 2 hotspots session and before `/init`, so the
> CLAUDE.md work started from a clean context. The hotspot discussion wasn't needed
> there, because CLAUDE.md and the docs carry the durable project knowledge.
> See `screenshots/clear.png`.

> **[/compact]** TODO: after running it, describe what Claude still remembered.
> `/compact Keep: TDD rules, F3 acceptance criteria, current test names,
> coupling.py structure. Drop: hotspot discussion.` See `screenshots/compact.png`.

> **[--continue]** TODO: after quitting and resuming with `claude --continue`, note
> what it remembered. See `screenshots/continue.png`.

## Demo

> **[DEMO]** `carto` on `psf/requests` (4,884 commits, 782 authors;
> `demo-requests.txt`). `tests/test_requests.py` is the top hotspot by far (254 revisions ×
> 3,094 lines). The coupling report flags `pyproject.toml` ↔ `src/requests/__init__.py`
> as cross-module (⚠): version bumps touch both. It also exposed a real limitation: after
> requests moved to `src/`, `src/requests/models.py` shows only 18 revisions, because
> `git log` without `--follow` leaves the older history under the deleted
> `requests/models.py` path.
