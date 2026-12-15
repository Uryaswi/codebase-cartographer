# /create-pr — changelog

`SKILL.md` is the live version (v2). `versions/SKILL.v1.md` is the original.

## v1 (commit 38eeb3e)
Five steps: Python checks, `git push -u origin HEAD`, fill the template,
`gh pr create`, report. Tested on real run 1 (this skill's own branch):
`docs/session-logs/p3-create-pr-v1-run1.txt`.

## v2: what changed and why
Every change answers a problem seen in run 1.

| # | Problem in the v1 run | v2 change |
|---|---|---|
| 1 | Only Python checks; most PRs now change `web/` | Checks chosen by changed area: Python and/or web (lint, format, typecheck, vitest) |
| 2 | Step 2 pushes, but `.claude/settings.json` denies `git push` (deliberately) | The user pushes; the skill prints the exact command and verifies with `ls-remote` |
| 3 | Hard-coded `origin` = Uryaswi's repo; PRs now go to the fork | Target remote `fork` when present, else `origin` |
| 4 | `gh pr create` without `-R` would open the PR on the wrong repository | Always `-R <owner/repo>` |
| 5 | `Closes #81` cannot close an issue in another repository | `Refs Uryaswi/codebase-cartographer#N` |
| 6 | No security review, though the DoD requires one | Runs `security-reviewer` before the push |
| 7 | 3 hook tests failed in a worktree (no `.venv`): environment, not code | Worktree note; the test helper itself was fixed in c9f4156 |
| + | macOS CI jobs cancelled in the queue were read as failures | Note to report them as infrastructure |

Tested on real run 2: `docs/session-logs/p3-create-pr-v2-run2.txt`.

### v2 review fixes (security-reviewer on this branch)
| Finding | Change |
|---|---|
| MEDIUM: a secret "fixed" by a new commit is still pushed in history | Stop on any secret; user rotates and rewrites history first |
| MEDIUM: open findings described in a public PR body | Body gets verdict + counts; details only with the user's OK |
| LOW: `ls-remote` check passes for any branch of that name | Compare remote SHA with `git rev-parse HEAD`; re-review after fixes |
| LOW: raw remote URL can echo an embedded token | Read the slug with `gh repo view ... nameWithOwner`; never log the URL |
