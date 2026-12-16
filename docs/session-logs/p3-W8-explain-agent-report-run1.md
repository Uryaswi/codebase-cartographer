# Codebase Cartographer risk report

All 15 flagged files still exist. Most of the findings are artifacts of how this repo is worked on, not risky code: 9 of the 15 involve `docs/session-logs/*.txt`, and the biggest hotspot is a lockfile. Session logs are test-run transcripts committed together with the code they record. I've put those findings together at the end, still listing each one with its numbers.

## Real risks

### `cartographer/cli.py` (hotspot: 9 revs × 138 lines = 1242; coupled 63% / 6 shared with `p3-C1-export.txt`)
This is the `carto` command-line entry point. It parses the `summary`/`hotspots`/`coupling`/`export` subcommands, loads commits and sends each one to an analysis function. It changes every time a feature is added: `--exclude` is declared three times, once per subcommand, and the `if args.command ==` chain grows each time.
**Action:** Move the shared arguments (`--repo`, `--exclude`, `--json`) into one helper like `_add_repo`. Replace the `if` chain with a lookup table from command name to handler. Add one CLI test per subcommand first, so the refactor has a safety net.

### `cartographer/analysis/coupling.py` (hotspot: 12 revs × 82 lines = 984)
This is the change-coupling engine. It drops excluded files and bulk commits, counts pairs of files that changed in the same commit, and computes `degree = 200*shared // (revA+revB)` and a `cross_module` flag. It has the most revisions of any source file, which suggests its rules are still settling. The rules in question are thresholds, whether exclusion happens before the commit-size check, and rounding.
**Action:** It's small and pure (no I/O), so just keep it that way. Any new rule needs a matching test first.

### `tests/unit/test_coupling.py` (hotspot: 7 revs × 163 = 1141; silo: 100% author-1; coupled 63% with `part3-tdd-test-runs.txt`)
This file has 19 tests pinning down coupling behaviour: pair counting, degree rounding, thresholds, sort order and module detection. Every change has come from author-1. The 63% coupling just reflects their red/green test-driven workflow, where each run gets pasted into the log.
**Action:** Have author-2 write the next test for `coupling.py`, paired with author-1.

### `cartographer/analysis/export.py` (silo: 8 revs, 100% author-2; coupled 88% / 8 shared with `p3-C1-export.txt`)
This builds the `carto-export/1` JSON document (commits, line counts, optional anonymised author names) that the web app consumes. Only author-2 has touched it. It is also one half of a contract between two languages that the coupling analysis can't see: `web/src/lib/snapshot/parse.ts` checks the same schema on the other side.
**Action:** Pair author-1 with author-2 on a contract test: `build_export` output, saved as a fixture, must pass `parseSnapshot`.

### `web/src/lib/snapshot/parse.ts` (coupled 100% / 4 shared with `p3-W1-snapshot-parse.txt`)
This parses and validates an uploaded export: schema ID, ISO dates, a 5 MB limit and a 50,000-commit limit. It has only been changed in sessions that were logged. Its real risk is drifting out of step with `export.py`, as described above.
**Action:** The same shared fixture test.

### `web/src/lib/auth/routes.ts` (coupled 100% / 3 shared with `p3-76-auth.txt`)
This holds the pure routing rules for auth: which paths need a session, and `safeCallbackUrl`, which blocks open redirects to `//host` and `/\host`. It's security-sensitive and has only 3 revisions so far.
**Action:** Add edge-case tests for encoded `%2F%2F` callbacks, absolute `https://` URLs and an empty string.

## Noise to exclude

- **`web/package-lock.json`** (3 × 11761 = 35283): this is a generated npm lockfile, and its score comes from size alone.
- **`docs/session-logs/part2-hotspots.txt`** (1 × 903 = 903): a Claude Code session transcript, changed once.
- **`part3-tdd-test-runs.txt`** (12 revs, 100% author-1), **`p3-C1-export.txt`** (10 revs, 100% author-2) and **`p3-W2-W4-analysis-ts.txt`** (6 revs, 100% author-2): logs of red/green test runs. A single author is expected here, because each person logs their own sessions.

**Action:** Re-run with `--exclude 'docs/session-logs/*' 'web/package-lock.json'` so the report shows real code risks. The `--exclude` flag already exists on all three analysis subcommands. Consider making these the default exclusions in the project config.
