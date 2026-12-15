# Sprint 2: Features, Claude Code mastery and bonus

**Dates:** 2026-12-15 ~10:30 PST → 2026-12-15 23:59 PST (deadline)
**Goal:** a team can sign in, create a workspace, upload a `carto export` snapshot and explore all
three analyses with roles enforced, built with hooks, review agents, skills and worktrees, plus
the three bonus items.

## Planning

Uryaswi was unreachable for the whole sprint, so Grace re-planned for a solo finish. She kept
Uryaswi's issue plan and cut the lowest-value scope so the core flow could be finished properly.

| Issue(s) | What | Owner | Result |
|---|---|---|---|
| #79, #80 | Hooks: protect files, format/lint on edit, tests on Stop | Grace | Done: fork PR #2 |
| #82, #83 | `security-reviewer` + `clear-reviewer` agents, OWASP map, PR template | Grace | Done: fork PR #3 |
| #27–#30 | C1 `carto export` (strict TDD) | Grace | Done: fork PR #4 |
| #37–#51 | W2–W4 TypeScript analysis ports (strict TDD) | Grace | Done: fork PR #5 |
| #31–#35, #52–#54 | W1 snapshot validation, W5 role policy (strict TDD) | Grace | Done: fork PR #6 |
| #36, #55, #56, #67–#70 | Upload, `requireRole()`, management, dashboard, thresholds, a11y, empty states | Grace | Done: fork PR #7 |
| #81 | `/create-pr` skill v1 → v2 from two real runs | Grace | Done: fork PR #8 |
| #40, #47, #89 | fast-check properties + Stryker mutation testing (bonus) | Grace | Done: fork PR #9 |
| #63–#66, #90 | "Explain this risk" with the Claude Agent SDK (bonus) | Grace | Done: fork PR #10 |
| #77, #78, #84, #91–#93 | Web PRD, memory and worktree evidence, sprint docs, standups | Grace | This docs PR |
| #57–#59 (W6 compare), #60–#62 (W7 ownership & notes), #72 (perf budget) | | — | **Cut**: lowest value per hour for one person; issues stay open |
| #94–#97 | Blog, video, reflections | Grace (+ Uryaswi's own reflection) | Grace records and publishes |

## What happened (PST)

| Time | Event |
|---|---|
| 10:46 | Hooks and review-agent branches started in parallel worktrees |
| 10:51–11:14 | Strict-TDD bursts: C1 export, then W1/W5 and W2–W4 interleaved in two worktrees |
| 11:56–11:59 | Fork PRs #2–#6 merged after review-agent fixes |
| 11:58–12:12 | Dashboard (fork PR #7). Review agents found a last-Admin race and false-success bugs, fixed in 8f53271 |
| 12:04–12:28 | `/create-pr` v1 run (found 7 problems), v2, run 2 opened fork PR #8 |
| 12:15–12:25 | fast-check + Stryker. Stryker found an untested glob branch, and the new tests exposed a URL-triggerable crash, which was fixed |
| 12:26–12:45 | Agent SDK explain-risks agent, then a real run on this repo (USD 0.22) |

## Retrospective

### Grace
*(Drafted from the commit and PR log; Grace to edit before submission.)*

**Went well**
- **Review agents found real bugs before merge.** In PR #7 they found two Admins able to demote
  each other into a workspace with no Admin, an unknown role value that deleted a member, and
  an "Added" message for someone who was already a member.
- **Mutation testing earned its keep.** It pointed at untested code, and the tests written there
  found a crash any Member could trigger with `?exclude=x[`.
- **The `/create-pr` skill improved from real use, not guesswork.** Run 1 would have opened the
  PR on the wrong repository and tried to push past a deny rule; v2 fixes both.
- **Worktrees kept every PR's diff to one feature,** so reviews stayed focused.

**Didn't go well**
- Claude made three skill commits without asking first, which broke the project's "ask before
  commit" rule. It disclosed this, and from then on it asked until Grace granted standing
  permission for the rest of the sprint.
- The Agent SDK's native binary is too big for a Vercel function, which forced a design change
  from an in-app button to a local/CI agent.
- Cutting W6/W7 means the "compare" and "ownership" stories are not in the demo.

**Actions (for after the deadline)**
1. Merge the fork back into `Uryaswi/codebase-cartographer` and re-run the macOS CI there.
2. Add a contract test that the Python `build_export` output passes TypeScript `parseSnapshot`
   (suggested by the explain-risks agent's report).
3. Pick up W6/W7 together with Uryaswi.

### Uryaswi
*(Left for Uryaswi: she was unreachable for the whole sprint.)*
