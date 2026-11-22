# HW4 Reflection — Codebase Cartographer

## 1. Project summary
Cartographer is a standard-library Python CLI (`carto`) that mines `git log` to show
risk you can't see in the code itself. **Hotspots** are large files that change often.
**Change coupling** is files that keep changing in the same commits, flagged with ⚠ when
they cross module boundaries. I built hotspots (F2) with Explore → Plan → Implement →
Commit, and change coupling (F3) with strict red-green-refactor TDD, one acceptance
criterion at a time.

## 2. Explore → Plan → Implement → Commit vs. my previous approach
Before this, my usual approach with AI coding tools was to ask for a whole feature in
one prompt and then debug what came back. <!-- TODO: adjust to your real habit -->

**Explore** paid off right away. Reading the code before planning showed that
`HotspotResult` was in the architecture doc but not in `models.py`, and that git log
paths are relative to the repo root rather than `--repo`. Without that, `carto hotspots
--repo subdir` would have quietly reported zero-size files.

**Plan.** Plan mode produced signatures, an edge-case table (deleted files, binary files,
ties, empty history), and a commit-by-commit breakdown. I approved it without pushing
back. The design already kept file I/O in the CLI, which is the rule I would have
enforced. In hindsight I should have challenged *something*, such as the missing
rename-history problem that later showed up in the `requests` demo.

**Implement + Commit.** Small steps gave a git history that reads like the plan
(`cbf29a3` → `6991c48` → `6fea478` → `252eb8d` → `97e5aeb`). They also made a mistake
easy to spot: a CLI test expected churn 5 but got 4, and because the step was small,
it was clear the *test's* arithmetic was wrong, not the code.

**Cost.** For a three-function feature, the full plan felt heavy. I'd skip formal Plan
mode for changes that touch a single file, and keep it for anything that crosses the
I/O boundary or changes the data model.

## 3. TDD through Claude Code
The CLAUDE.md rules ("never write implementation during RED, never edit tests during
GREEN") held for all six criteria. Every `test(coupling): RED` commit comes before its
`feat(coupling): GREEN` commit, and the captured pytest output for each step is in
`docs/session-logs/part3-tdd-test-runs.txt`. The GREEN steps really were minimal. AC1
hard-coded `degree=0` and `cross_module=False`, and later tests forced those to become
real.

Writing tests first **surfaced ambiguity** in the PRD:
- Ordering: the four-level tie-break only became concrete once the test needed an exact
  expected list. I arranged the input so that insertion order would fail.
- Thresholds: "≥" vs ">" wasn't obvious, so it got its own test (`min_degree=23`
  keeps a pair with degree 23).
- Large commits: one boundary test (a commit exactly at the limit) passed during RED.
  It was a characterization test, and I kept it to lock in the boundary.
- Rounding: `200 * 1 // 3 = 66`, not 67, was worth a dedicated test.

**REFACTOR** steps were useful five times out of six: counting helpers, the
`_eligible_commits` filter pipeline, a named sort key, and `_module_of`. AC1's refactor
was skipped honestly because the suggested helper already existed.

## 4. Context management: what worked best
**CLAUDE.md + @imports** did the most work. With the PRD and architecture imported,
the TDD rules, the "analysis is pure" rule, and Conventional Commit messages were
followed without reminders. `/init` was good at *facts* (single-test syntax, CI matrix,
`repo_root`, test helpers) but had no *rules*: no Do/Don't list, no TDD workflow, no
imports. The final version is my rules plus the facts `/init` discovered.

**/clear** between the hotspot work and `/init` kept the CLAUDE.md work from being
anchored on hotspot details.

**/compact** <!-- TODO: what focus text you gave, and what Claude still remembered -->

**--continue** <!-- TODO: did resuming keep enough TDD state to carry on? -->

**Permissions vs. CLAUDE.md.** "Don't push" in CLAUDE.md is a request the model can
misread or forget. The `Bash(git push *)` deny rule in `.claude/settings.json` is
enforced by the harness, and asking Claude to push was simply blocked. I use CLAUDE.md
to steer behavior and permissions for anything that must never happen.

## 5. What I'd do differently
- Push back in Plan mode on purpose, especially on known limitations. The rename
  history gap (`git log` without `--follow`) only surfaced in the real-repo demo.
- Run the real-repo demo *before* finishing a feature. `requests` showed that docs
  and vendored folders dominate the results unless you exclude them, which argues for
  sensible default excludes.

## Appendix
- Annotated session log: `docs/session-logs/annotated-session-log.md`
- TDD test runs: `docs/session-logs/part3-tdd-test-runs.txt`
- Demo output: `docs/session-logs/demo-requests.txt`
- Key commits: see `git log --oneline` (setup → hotspots plan + 4 feature commits →
  /init → CLAUDE.md rewrite → 6× RED/GREEN + 5× REFACTOR → coupling CLI)
