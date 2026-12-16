# Codebase Cartographer risk report

The repository has 80 commits, 138 files and 2 authors, all between 2026-11-21 and 2026-12-16. With only 25 days of history, every number below is small and should be read as a rough signal. File descriptions are guesses based on the paths alone.

## Hotspots

### `cartographer/cli.py` (score 1242)
- **What it probably is (guess):** the command-line entry point that connects the analysis modules together.
- **Why it's risky:** It has the highest hotspot score: 9 revisions × 138 lines. It has had 154 lines of churn, more than its current size, so most of it has been rewritten. It is also coupled with both export test files.
- **Action:** Move each subcommand's logic into `cartographer/analysis/`, so `cli.py` only parses arguments and hands off to that code.

### `tests/unit/test_coupling.py` (score 1141)
- **What it probably is (guess):** unit tests for the coupling-degree formula.
- **Why it's risky:** 7 revisions and 185 lines of churn on a 163-line file. author-1 wrote all 7 commits, so it is also a knowledge silo.
- **Action:** Get author-2 to review it. Turn repeated cases into tables with `pytest.mark.parametrize` so each new case is one row instead of a new function.

### `cartographer/analysis/coupling.py` (score 984)
- **What it probably is (guess):** works out which files change in the same commits, and how strongly.
- **Why it's risky:** It has the most revisions (12) of any file. Its 174 lines of churn on 82 lines means it has been rewritten about twice. Small, central files that change this often tend to hide edge-case bugs.
- **Action:** Add property-based tests, for example with Hypothesis. Good properties: the degree stays between 0 and 100, and swapping A and B gives the same result.

### `CLAUDE.md` (score 665)
- **What it probably is (guess):** instructions for AI coding agents working in the repo.
- **Why it's risky:** 7 revisions × 95 lines. Docs that change this often go out of date or contradict themselves.
- **Action:** Look through it for rules that `web/CLAUDE.md` repeats or contradicts, and keep only one copy of each.

### `web/src/lib/snapshot/parse.ts` (score 532)
- **What it probably is (guess):** parses the exported analysis snapshot for the web UI.
- **Why it's risky:** 4 revisions × 133 lines. It is where Python output meets TypeScript, so it breaks without warning when the export format changes.
- **Action:** Add a Vitest test that parses a real `export.py` output fixture. Regenerate that fixture whenever the export format changes.

## Cross-module coupling

### `export.py` ↔ `tests/unit/test_export.py` (degree 54%)
- **Why it's risky:** They share 3 commits. `export.py` has 8 revisions but the test file has only 3, so 5 changes to `export.py` happened without touching its unit tests.
- **Action:** Treat "this change has no test change" as a review question for `export.py`.

### `export.py` ↔ `tests/cli/test_export.py` (degree 50%)
- **Why it's risky:** 3 shared commits. Changes to the exporter also break the end-to-end CLI tests, which means the output format is checked in two places.
- **Action:** Keep exact-format checks in the unit tests. Have the CLI tests check only exit codes and that the files exist.

### `cli.py` ↔ `tests/unit/test_export.py` (degree 50%)
- **Why it's risky:** A *unit* test changing together with the CLI suggests the unit tests import or run CLI code.
- **Action:** Point those tests directly at `export.py`'s API instead of going through the CLI.

### `cli.py` ↔ `tests/cli/test_export.py` (degree 46%)
- **Why it's risky:** It shares 3 commits, but `get_coupling_pair` returns no finding for this pair, so the report and the tool data disagree.
- **Action:** Check whether this pair falls under the tool's threshold before acting on it. If it is real, the fix is the same as for `cli.py` above.

## Knowledge silos

### `cartographer/analysis/export.py` (8/8 by author-2)
- **Why it's risky:** author-1 has never changed it, yet it feeds both the CLI and the web UI. It also appears in two of the coupling pairs above.
- **Action:** Pair author-1 with author-2 on the next change to `export.py`.

### `tests/unit/test_coupling.py` (7/7 by author-1)
- **Why it's risky:** See the hotspot section above. It is both high-churn and single-author.
- **Action:** author-2 reviews the next pull request that touches it.

### `web/CLAUDE.md` (5/5 by author-2)
- **Why it's risky:** Only one person has written the web-side agent instructions.
- **Action:** author-1 reads it and checks it against the root `CLAUDE.md`.

### `cartographer/analysis/knowledge.py` (4/4 by author-1)
- **What it probably is (guess):** the module that computes these silo findings.
- **Why it's risky:** Only author-1 has ever changed the code that measures knowledge silos.
- **Action:** author-2 adds a test, for example that a file with two authors at 50% each is not reported as a silo.

### `cartographer/models.py` (4/4 by author-1)
- **What it probably is (guess):** shared data classes used by every analysis module.
- **Why it's risky:** Everything depends on it, but only author-1 has changed it, so a schema change could quietly break `export.py`, which only author-2 knows.
- **Action:** Ask for a review from both authors on any change to `models.py`.
