# Codebase Cartographer — Product Requirements

## Problem
Every codebase has risk that's invisible in the code itself: files that secretly
depend on each other, files that change constantly, and areas only one person
understands. That information is sitting in the git history, but nobody reads
thousands of commits. Cartographer mines git history and maps that hidden risk.

## Users
- Developers joining an unfamiliar codebase ("where are the landmines?")
- Tech leads deciding what to refactor first
- Students and reviewers analyzing their own projects

## Interface
A command-line tool, run inside (or pointed at) any git repository:

```
carto summary   [--repo PATH]
carto hotspots  [--repo PATH] [--top N] [--exclude GLOB ...] [--json]
carto coupling  [--repo PATH] [--min-shared N] [--min-degree PCT]
                [--max-changeset N] [--exclude GLOB ...] [--json]
carto knowledge [--repo PATH] [--min-share PCT] [--min-revs N]
                [--exclude GLOB ...] [--json]
```

---

## F1 — Git history ingestion + `summary` (scaffold)
- Runs `git log` (format defined in architecture.md) and parses it into `Commit` objects.
- `carto summary` prints: total commits, number of distinct authors,
  number of distinct files touched, first and last commit date.
- Binary files (numstat `-`) count as 0 lines added/deleted.
- Renames (`old => new`, `dir/{old => new}/file`) are recorded under the NEW path.

## F2 — Hotspots (Part 2 feature: Explore → Plan → Implement → Commit)
A hotspot is a file that is both large and frequently changed; these are where
bugs concentrate.
- `revisions(f)` = number of commits touching file f.
- `churn(f)` = total lines added + deleted for f across all commits.
- `size(f)` = current number of lines of f in the working tree.
  Files that no longer exist are skipped.
- `score(f)` = `revisions(f) * size(f)`.
- Output: top N files (default 10) sorted by score desc, then path asc,
  showing path, revisions, churn, size, score.
- `--exclude` globs (e.g. `*.lock`, `docs/*`) remove matching files.
- `--json` outputs the same data as a JSON array.

## F3 — Change Coupling (Part 3 feature: strict TDD)
Files that repeatedly change in the same commits are coupled, even when no
import links them. Coupling across modules is the most dangerous kind,
because it's invisible when reading the code.

Definitions (computed AFTER exclusions and large-commit filtering):
- `revs(f)` = number of commits touching f.
- `shared(a, b)` = number of commits touching both a and b.
- `degree(a, b)` = `(200 * shared) // (revs(a) + revs(b))`
  (integer percent; shared divided by average revisions, rounded down).

Acceptance criteria:
- **AC1 — Pair counting.** For each commit, every unordered pair of distinct
  files is counted once. Pairs are stored with `file_a < file_b`
  (alphabetical). A file is never paired with itself. A commit touching
  one file produces no pairs.
- **AC2 — Coupling degree.** Each result reports `shared`, `revs_a`, `revs_b`,
  and `degree` using the formula above.
- **AC3 — Large commits ignored.** Commits touching more than
  `max_changeset_size` files (default 30) are excluded entirely, from both
  `revs` and `shared`. These are usually bulk reformatting or renames, not
  real coupling.
- **AC4 — Thresholds and ordering.** Only pairs with
  `shared >= min_shared` (default 3) AND `degree >= min_degree` (default 30)
  are returned, sorted by degree desc, then shared desc, then file_a asc,
  then file_b asc.
- **AC5 — Exclusions.** Files matching any `exclude` glob are removed from
  each commit BEFORE the changeset-size check and before counting.
- **AC6 — Cross-module flag.** Each result has `cross_module = True` when the
  two files have different top-level directories. Files at the repository
  root belong to module `"."`.
- **AC7 (CLI, not TDD-critical).** `carto coupling` prints results as a table
  (cross-module pairs marked with `⚠`) or JSON with `--json`.

## F4 — Knowledge risk / bus factor (HW5: built with the `/tdd-criterion` skill)
A file that only one person ever changes is a knowledge silo: if that person
leaves, nobody understands it. Built with strict TDD, like F3.

Definitions (computed AFTER exclusions):
- `revs(f)` = number of commits touching f (a commit counts once per file).
- `authors(f)` = number of distinct authors of commits touching f.
- `top_author(f)` = the author with the most commits touching f.
- `top_commits(f)` = number of commits by `top_author(f)` touching f.
- `share(f)` = `(100 * top_commits) // revs` (integer percent, rounded down).

Acceptance criteria:
- **AC1 — Author statistics.** Each result reports `path`, `revs`,
  `authors`, `top_author`, `top_commits`, and `share` using the definitions
  above. A file listed twice in one commit still counts once.
- **AC2 — Top-author tie-break.** When several authors share the highest
  commit count for a file, `top_author` is the alphabetically smallest name.
- **AC3 — Thresholds and ordering.** Only files with `revs >= min_revs`
  (default 3) AND `share >= min_share` (default 80) are returned, sorted by
  share desc, then revs desc, then path asc.
- **AC4 — Exclusions.** Files matching any `exclude` glob are ignored.
- **AC5 (CLI, not TDD-critical).** `carto knowledge [--repo PATH]
  [--min-share PCT] [--min-revs N] [--exclude GLOB ...] [--json]` prints a
  table (PATH, REVS, AUTHORS, TOP AUTHOR, SHARE) or a JSON array.

## Non-goals
- No GUI or web UI.
- No network access, no GitHub API: local git history only.
- No language-specific parsing (size is plain line count).
