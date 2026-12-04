---
name: tdd-criterion
description: Implement one PRD acceptance criterion (e.g. "F4 AC1") with strict RED -> GREEN -> REFACTOR TDD and one commit per step. Use when the user asks to build, test-drive, or implement an acceptance criterion from docs/PRD.md.
argument-hint: "<feature> <AC>   e.g. F4 AC1"
---

# /tdd-criterion (v1)

Implement exactly ONE acceptance criterion from `docs/PRD.md` using strict TDD.

Input: `$ARGUMENTS` names the feature and criterion, e.g. `F4 AC1`.

## Steps

1. **Read the criterion.** Open `docs/PRD.md`, find the feature and the
   acceptance criterion named in `$ARGUMENTS`, and quote it back to the user.
2. **RED.** Write failing unit tests for that criterion only, in
   `tests/unit/test_<area>.py`, using a `make_commit(...)` helper.
   Run `pytest -q` and show the failure.
   Commit: `test(<area>): RED - <criterion>`.
3. **GREEN.** Write the minimum code in `cartographer/analysis/<area>.py`
   to make the tests pass. Run `pytest -q`.
   Commit: `feat(<area>): GREEN - <criterion>`.
4. **REFACTOR.** Improve names and structure without changing behavior.
   Run `pytest -q`; tests must stay green.
   Commit: `refactor(<area>): <what changed>`.
5. Report what was done.

## Rules
- Do not write implementation code during RED.
- Do not modify existing tests to make them pass.
- Analysis code must stay pure (no subprocess, no file I/O).
- Use integer math and deterministic sorting.
