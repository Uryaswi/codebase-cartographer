# Your git history knows where the bugs are: building Codebase Cartographer with Claude Code

*By Uryaswi Bhowmick and Grace Meng. Draft: Grace edits, then publishes on dev.to or Medium
and puts the URL on issue #94 and in the README.*

## The problem: risk you can't see by reading code

Open any mature repository and ask: where are the landmines? The code won't tell you. The git
history will:

- **Hotspots:** files that are both large and changed constantly. Bugs concentrate where
  complexity meets churn.
- **Change coupling:** files that keep changing in the same commits, even with no import between
  them. When they live in different modules, the dependency is invisible in code review.
- **Knowledge silos:** files that only one person ever touches. If that person leaves, nobody
  understands them.

Nobody reads thousands of commits, so we built **Codebase Cartographer**. It is a Python CLI that
mines `git log`, plus a Next.js web app where a team shares the results.

## Architecture in one paragraph

`carto` (Python, standard library only) parses `git log --numstat` into frozen dataclasses and
runs three **pure** analyses. `carto export --anonymize` writes a versioned JSON snapshot. The
web app (Next.js 16, Prisma/Postgres, Auth.js with GitHub) validates that snapshot at the
boundary before storing it, and renders the same three analyses from **TypeScript ports with
identical formulas**: `score = revisions × lines`, `degree = 200·shared // (revsA + revsB)`,
`share = 100·top // revs`. Every server action checks the caller's role first, and non-members
get a 404 so a workspace's existence never leaks.

*(Insert the Mermaid diagram from the README as an image.)*

## Pure functions made TDD practical

The rule that shaped everything is that analysis code is pure: `list[Commit]` in, results out.
There is no subprocess, no file I/O and no clock. Only `gitlog.py` may shell out. This made
strict TDD cheap, so every acceptance criterion became a RED commit, a GREEN commit and a
REFACTOR commit. Ten seconds of `git log --oneline` shows the rhythm.

It also made the code testable in two stronger ways:

- **Property-based tests (fast-check).** Instead of hand-picked examples, we state invariants
  that must hold for *any* history. For example, "raising a threshold only removes results",
  "the result is the same whatever the commit order", and "the snapshot parser never throws,
  whatever the input".
- **Mutation testing (Stryker).** Stryker changes the code (`<` to `<=`, deletes a branch) and
  checks whether some test fails. Our first score was 85.65%. The weakest file was the glob
  matcher, where Stryker showed a branch no test ever reached. Writing tests for it, and checking
  them against Python's `fnmatch`, exposed a real bug: an unclosed `[` made `new RegExp` throw.
  Exclude patterns come from the URL, so **any Member could crash the dashboard with a link**.
  After the fix the score was 89.96%.

## The Claude Code workflow

We treated Claude Code as a team member with guardrails, not as autocomplete.

**CLAUDE.md as the contract.** Architecture rules ("analysis is pure", "only gitlog.py runs
git"), conventions and the TDD workflow live in `CLAUDE.md`, so every session starts from the
same rules.

**Hooks enforce what prompts only ask for.**
- A PreToolUse hook blocks reads and edits of `.env*` files at any depth, edits to applied
  migrations, and edits to lockfiles. It fails closed on malformed input.
- A PostToolUse hook runs ruff, Prettier and ESLint on every edit.
- A Stop hook runs the test suites for whatever changed, and won't let a turn end red.

**Writer/reviewer with agents.** Two agent definitions review every PR as separate sessions:
`security-reviewer` (OWASP Top 10 2025) and `clear-reviewer` (Context, Logic, Edge cases,
Architecture, Risk). On the dashboard PR they found a race in which two Admins demoting each
other at the same moment could leave a workspace with no Admin. They also found that an
unexpected role value deleted the member, and that "Added X" appeared for people who were
already members. All of these were fixed before merge, with 16 new tests.

**Skills that learn from real runs.** `/create-pr` v1 looked reasonable. Its first real run
would have run only the Python checks on a web change, tried to push past the project's deny
rule, and opened the PR on the wrong repository. v2 fixed seven such problems. Its own security
review then found four more, including "a secret 'fixed' by a later commit is still published by
the push".

**Worktrees for parallel work.** Each feature had its own `git worktree`, so the snapshot
validator and the three analysis ports were built side by side and their TDD commits interleave
in the log. Every PR diff was one feature.

**The Agent SDK for the AI step.** "Explain this risk" is an agent built on the Claude Agent SDK.
It gets the analysis results and read-only tools (Read, Grep, Glob). A pure guard function,
wired into `canUseTool`, keeps it inside the repository and away from `.env` files. On our own
repo it took 12 turns and USD 0.22. It found something the metrics can't show: the Python
exporter and the TypeScript parser share a format with no test enforcing it. One constraint
surprised us: the SDK's native binary (~312 MB) doesn't fit in a Vercel function (250 MB). So
the agent runs locally or in CI, not behind a button.

## What we'd tell another team
1. **Make the core pure.** It unlocks TDD, property tests and mutation testing almost for free.
2. **Put rules in hooks, not prompts.** A prompt says "don't read .env"; a hook makes it
   impossible.
3. **Review with a fresh context.** The reviewer agent didn't write the code, and it found bugs
   the writer had reasoned past.
4. **Iterate skills on real runs.** v1 of every skill was wrong in ways we couldn't have
   predicted.

*Code: github.com/Uryaswi/codebase-cartographer · Live: codebase-cartographer-silk.vercel.app*
