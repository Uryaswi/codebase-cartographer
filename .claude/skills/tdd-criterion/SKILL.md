---
name: tdd-criterion
description: Implement one PRD acceptance criterion (e.g. "F4 AC2" or GitHub issue "#16") with strict RED -> GREEN -> REFACTOR TDD, one commit per step, lint-clean, with a saved session log. Use when the user asks to build, test-drive, or implement an acceptance criterion from docs/PRD.md or a GitHub issue for one.
argument-hint: "<feature> <AC> | #<issue>   e.g. F4 AC2, or #16"
---

# /tdd-criterion (v2)

Implement exactly ONE acceptance criterion using strict TDD. The user invoking
this skill authorizes the three local commits it makes. Never push.

Input `$ARGUMENTS`: either `F<n> AC<m>` (e.g. `F4 AC2`) or a GitHub issue
reference `#<n>` for one criterion.

## 0. Resolve the criterion
- `#<n>`: read the issue with the **GitHub MCP** (`mcp__github__issue_read`,
  or `mcp__github__get_issue` on older servers; owner/repo from
  `git remote get-url origin`). Only if the MCP is unavailable, fall back to
  `gh issue view <n>` and say so. Extract the `F<n> AC<m>` it names.
- Quote the criterion verbatim from `docs/PRD.md`, and also read the feature's
  definitions and **every later AC of the same feature** (see step 2).
- Area (module) by feature: F2 -> `hotspots`, F3 -> `coupling`,
  F4 -> `knowledge`. Tests: `tests/unit/test_<area>.py`;
  code: `cartographer/analysis/<area>.py`.
- If the criterion is already covered by existing passing tests, stop and say so.

## 1. Session log
Append every step's command and output tail to
`docs/session-logs/hw5-<feature>-<ac>.txt` (e.g. `hw5-F4-AC2.txt`), with a
header line `=== /tdd-criterion v2 — <criterion> — <STEP> ===`.

## 2. RED — failing tests only
- Reuse the test file's existing `make_commit` helper; extend it only if the
  criterion needs a field it lacks (e.g. `author` for F4).
- Tests must not depend on defaults that a LATER criterion will change: pass
  permissive options explicitly (e.g. `min_revs=1, min_share=0`), so later
  criteria never force edits to these tests.
- A valid RED fails on an **assertion**, while the rest of the suite still
  runs. If the module or function does not exist yet, add only an interface
  stub (dataclass in `models.py`, function signature returning `[]`) so the
  failure is behavioral, not an `ImportError`. No logic in the stub.
- Run `pytest -q`. Show the failing test names and the passed/failed counts.
  If the new tests unexpectedly pass, stop and report: the criterion is
  already satisfied or the test is wrong.
- Commit: `test(<area>): RED - <AC> <short criterion>`

## 3. GREEN — minimum code
- Only enough code in `cartographer/analysis/<area>.py` to pass. No features
  from later criteria.
- Run `pytest -q`, `ruff check .`, `ruff format --check .`; all must pass
  BEFORE committing (CI runs all three).
- Commit: `feat(<area>): GREEN - <AC> <short criterion>`

## 4. REFACTOR — no behavior change
- Check against CLAUDE.md: functions under ~30 lines, type hints, keyword-only
  options, integer math, deterministic sort with path tie-breakers, pure
  analysis (no subprocess / file I/O / clock).
- Do not touch tests. Re-run pytest + ruff check + ruff format --check.
- If nothing is worth improving, say so and skip this commit rather than
  making a cosmetic one.
- Commit: `refactor(<area>): <what changed>`

## 5. Report
A short table: step, commit hash, test counts. Then the log file path. If the
input was an issue, offer (do not do it unasked) to comment the commit
hashes on it via the GitHub MCP.

## Commit rules
- Commits are authored by the user's git identity. Add NO `Co-Authored-By`
  or other attribution trailer. If an issue was given, add body `Refs #<n>`.
- Stage only the files of that step (`git add <paths>`, never `git add -A`).

## Never
- Write implementation logic during RED.
- Modify or delete existing tests to make them pass.
- Add dependencies, push, or close issues.
