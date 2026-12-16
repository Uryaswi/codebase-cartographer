# Parallel development with git worktrees (#84)

Every Project 3 feature after the scaffold was built in its own `git worktree`: a separate
checkout and branch next to the main clone. Claude could therefore work on one feature while
another feature's tests ran, and no branch ever had half-finished work from another.

## Setup

```bash
# from the main clone; branch from the fork's main (remote "fork")
git fetch fork
git worktree add ../carto-wt-w1       -b feat/31-36-snapshot-upload fork/main
git worktree add ../carto-wt-analysis -b feat/37-51-analysis-ts     fork/main

# web worktrees reuse the main clone's dependencies and generated Prisma client
cd ../carto-wt-w1/web
ln -s ~/codebase-cartographer/web/node_modules node_modules
ln -s ~/codebase-cartographer/web/src/generated src/generated
# keep the symlinked generated client out of `git status` in every worktree
echo "web/src/generated" >> "$(git rev-parse --git-common-dir)/info/exclude"
```

A worktree that adds a dependency (`carto-wt-quality`, `carto-wt-agent`) runs its own `npm ci`
instead of the symlink, so the main clone's `node_modules` never changes underneath another
branch.

## `git worktree list` (2026-12-15, about 12:50 PST)

```
~/codebase-cartographer  353379f [main]
~/carto-wt-82-83         0f9ec03 [feat/82-83-review-agents]
~/carto-wt-agent         212b816 [feat/w8-explain-agent]
~/carto-wt-analysis      a4df89f [feat/37-51-analysis-ts]
~/carto-wt-dash          8f53271 [feat/36-56-67-dashboard]
~/carto-wt-docs          f2a0e0d [docs/p3-final]
~/carto-wt-export        62a8435 [feat/27-30-carto-export]
~/carto-wt-quality       26caeff [test/fastcheck-stryker]
~/carto-wt-skill         4900bd4 [feat/81-create-pr-skill]
~/carto-wt-w1            b1bf99d [feat/31-36-snapshot-upload]
```

## Two features at the same time: W1/W5 and W2–W4

`feat/31-36-snapshot-upload` (snapshot validation and role policy) and `feat/37-51-analysis-ts`
(the three TypeScript analysis ports) were developed side by side. Their strict-TDD commits
interleave (times are PST, 2026-12-15):

```
11:09:40 1dbe3d2 [W1]       test(snapshot): RED - W1 AC1 parse valid carto-export/1, AC2 field errors
11:10:11 62e1b9d [W1]       feat(snapshot): GREEN - W1 AC1, AC2
11:10:42 188b23d [W1]       test(snapshot): RED - W1 AC3 unsafe paths, AC4 oversized, AC5 duplicates
11:11:09 fbf1925 [W1]       feat(snapshot): GREEN - W1 AC3, AC4, AC5
11:11:48 70b6451 [analysis] test(analysis): RED - W2 hotspots TS port
11:12:03 05946a0 [analysis] feat(analysis): GREEN - W2 hotspots TS port
11:12:46 6c04ef8 [analysis] test(analysis): RED - W3 coupling TS port
11:13:06 8a814bc [analysis] feat(analysis): GREEN - W3 coupling TS port
11:13:10 31aba4e [analysis] test(analysis): RED - W4 knowledge risk TS port
11:13:23 3f817c5 [analysis] feat(analysis): GREEN - W4 knowledge risk TS port
11:13:37 a4df89f [analysis] refactor(analysis): extract countChanges from rankHotspots
11:14:03 d9b3f7e [W1]       test(auth): RED - W5 AC1 role table, AC2 404, AC3 last Admin
11:14:15 b1bf99d [W1]       feat(auth): GREEN - W5 AC1, AC2, AC3
```

Both branches merged through PRs: fork PR #5 (analysis) and fork PR #6 (W1/W5), at 11:59 PST.

`git log --graph` shows the two branches in parallel up to their merges:

```
* |   1909528 Merge pull request #6 from shanmeng/feat/31-36-snapshot-upload
|\ \
| * | b1bf99d feat(auth): GREEN - W5 AC1 role table, AC2 non-members 404, AC3 last Admin
| * | d9b3f7e test(auth): RED - W5 ...
| * | fbf1925 feat(snapshot): GREEN - W1 AC3 ...
| * | 62e1b9d feat(snapshot): GREEN - W1 AC1 ...
* | |   58aa84c Merge pull request #5 from shanmeng/feat/37-51-analysis-ts
|\ \ \
| * | | a4df89f refactor(analysis): extract countChanges from rankHotspots
| * | | 3f817c5 feat(analysis): GREEN - W4 knowledge risk TS port (AC1-AC4)
| * | | 8a814bc feat(analysis): GREEN - W3 coupling TS port (AC1-AC6)
```

Two more parallel pairs, each merged by its own PR:
- `feat/79-80-hooks` and `feat/82-83-review-agents`: both first committed at 10:46 PST, then
  fork PRs #2 and #3.
- `test/fastcheck-stryker` and `feat/w8-explain-agent`: built together in the afternoon, then
  fork PRs #9 and #10.

## How the sessions were run (honest note)

There is no screenshot of two Claude windows. Grace's partner was unreachable on the final day,
so one Claude Code session drove all the worktrees, moving between them by absolute path. Long
jobs (test runs, Stryker, production builds) ran in one worktree while code was written in
another. The writer/reviewer step ran as **separate background agent sessions**: the
`clear-reviewer` and `security-reviewer` subagents. They reviewed one worktree's PR while the
main session kept building in the next one. Their comments are on fork PRs #2, #3, #7, #9 and
#10.

## What worktrees bought us
- **No context bleed:** each PR diff contains only its feature; the review agents saw clean diffs.
- **Main stayed releasable:** Vercel deploys from `main`, which never had half-finished work.
- **Cheap to throw away:** `git worktree remove ../carto-wt-<name>` after the merge.
- **Gotchas we hit:**
  - Symlinked `src/generated` showed as untracked until we added it to the common
    `info/exclude`.
  - Turbopack refuses symlinked `node_modules` outside the project root for `next build`, so
    build-checking worktrees need a real `npm ci`.
  - The hook tests assumed a `.venv` inside the checkout; that was fixed in fork PR #8.
