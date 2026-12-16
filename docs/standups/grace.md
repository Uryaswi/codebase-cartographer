# Async standups: Grace

> **How these were written:** the whole Project 3 build was squeezed into one day (2026-12-15),
> and no standups were posted live. These six entries were **written afterwards from the commit,
> PR and session-log timeline**, one at each natural checkpoint, so they are honest about what
> was known at that time. Grace reviews them before submission. Uryaswi's standups are hers to
> add (`docs/standups/uryaswi.md`); she was unreachable for most of the day.

## Sprint 1

### S1-1: 2026-12-14 23:55 PST (planning)
- **Done:** read Uryaswi's issue plan (#27–#74); wrote the foundation, Claude Code, CI/CD and
  deliverable issues (#75–#98).
- **Next:** scaffold the web app (#75), then GitHub sign-in with strict TDD (#76).
- **Blockers:** none yet. Open question: who owns Vercel and the OAuth App? Both need the repo
  owner (Uryaswi).

### S1-2: 2026-12-15 01:10 PST
- **Done:** scaffold merged-ready (PR #99); auth RED → GREEN → REFACTOR (PR #100; log
  `docs/session-logs/p3-76-auth.txt`); CI workflow with coverage gate and E2E (PR #101).
- **Next:** `npm audit` gate (#85), Gitleaks (#87), CodeQL (#86).
- **Blockers:** stacked PRs: #100 is based on #99's branch. Merge #99 first.

### S1-3: 2026-12-15 10:30 PST (sprint end)
- **Done:** PRs #102–#104 (audit, Gitleaks, CodeQL); #99–#104 merged with green Ubuntu CI.
  Production deployed from the fork; GitHub sign-in works on
  https://codebase-cartographer-silk.vercel.app.
- **Next:** sprint 2: hooks and review agents in parallel worktrees, then C1/W1–W5 with TDD.
- **Blockers:** Uryaswi is unreachable until after the deadline (flight). Worked around it by
  using the fork `shanmeng/codebase-cartographer` for secrets and deploys. Merging #99 with
  `--delete-branch` closed #100; fixed by re-pushing and retargeting.

## Sprint 2

### S2-1: 2026-12-15 11:20 PST
- **Done:** hooks (fork PR #2) and review agents + OWASP map + PR template (fork PR #3), both with
  review-agent comments addressed; C1 `carto export` with strict TDD (fork PR #4); W1/W5 and
  W2–W4 TDD in two worktrees (fork PRs #5, #6).
- **Next:** dashboard: server actions, `requireRole()`, upload, three analysis tabs (#36, #55,
  #56, #67–#70).
- **Blockers:** macOS CI jobs get cancelled with no runner. Treating them as infrastructure,
  with Ubuntu as the signal.

### S2-2: 2026-12-15 12:30 PST
- **Done:** dashboard merged (fork PR #7). Reviews caught a last-Admin race, role-value deletion
  and false-success messages, all fixed with 16 new tests. `/create-pr` v1 → v2 from two real
  runs (fork PR #8). fast-check + Stryker (fork PR #9): Stryker led to a URL-triggerable glob
  crash, now fixed.
- **Next:** Claude Agent SDK "explain this risk" (#90); docs (#77, #78, #84, #91–#93).
- **Blockers:** the Agent SDK binary (~312 MB) is over Vercel's 250 MB function limit, so it
  moves to a local/CI agent.

### S2-3: 2026-12-15 13:00 PST
- **Done:** explain-risks agent (fork PR #10). Real run on this repo: 12 turns, USD 0.22, report
  committed. Docs PR with the web PRD, memory and worktree evidence, sprint docs and standups.
- **Next:** merge fork PRs #8–#11; README with architecture diagram; video recording, blog
  and reflection (Grace); Google Form.
- **Blockers:** none technical. W6/W7 cut for time.
