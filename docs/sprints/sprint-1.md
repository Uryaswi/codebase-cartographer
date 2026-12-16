# Sprint 1: Foundation, CI/CD and security

**Dates:** 2026-12-14 22:54 PST → 2026-12-15 ~10:30 PST
**Goal:** a deployable, tested, secured skeleton. The Next.js app has GitHub sign-in, every PR
runs lint, typecheck, tests and E2E, and secrets scanning, dependency scanning and SAST gate
merges.

## Planning

The plan is the GitHub issue set in `Uryaswi/codebase-cartographer`:
- **Uryaswi** wrote the product issues on 2026-12-14 at 22:54 PST: C1, W1–W9 and Release
  (#27–#74), with acceptance criteria and a Definition of Done on each.
- **Grace** wrote the foundation, Claude Code, CI/CD, process and deliverable issues at 23:49
  PST (#75–#98).

| Issue | What | Owner | Result |
|---|---|---|---|
| #75 | Next.js scaffold (TypeScript, Prisma, Vitest, Playwright, ESLint, Prettier) | Grace | Done: PR #99 |
| #76 | GitHub sign-in with Auth.js; anonymous `/w` redirects (strict TDD) | Grace | Done: PR #100 |
| #73 | CI: 70% coverage gate and E2E suite | Grace | Done: PR #101 |
| #85 | CI: `npm audit` on high/critical | Grace | Done: PR #102 |
| #87 | Gitleaks pre-commit + full-history CI scan | Grace | Done: PR #103 |
| #86 | CodeQL SAST (TS/JS, Python, Actions), fail on high/critical | Grace | Done: PR #104 |
| #71 | Deploy to Vercel with Postgres and GitHub OAuth | Grace | Done on the fork (see below) |
| C1–W9 product work | | Uryaswi + Grace | Moved to sprint 2 |

## What happened

- PRs #99–#104 were opened between 00:46 and 09:07 PST and merged at 10:18–10:20 PST, each with
  CI green on Ubuntu.
- **Blocker (during the sprint):** Uryaswi said in Slack that she would be on a ~13-hour flight and
  unreachable until after the deadline. She owns the repository. Grace has write access but not
  admin, so she could not add repository secrets, connect Vercel or configure OAuth.
- **Decision:** keep issues and PRs #99–#104 in the original repository. Fork to
  `shanmeng/codebase-cartographer` for everything that needs secrets or a deployment (CI
  secrets, Vercel, the GitHub OAuth App). Merge the fork back into the original at the end.
- Vercel production went live from the fork at https://codebase-cartographer-silk.vercel.app,
  using Prisma Postgres. Fork PR #1 (merged 10:24 PST) switched Prisma migrations to the direct
  connection; GitHub sign-in on production was verified right after.

## Retrospective

### Grace
*(Drafted from the commit and PR log; Grace to edit before submission.)*

**Went well**
- Strict TDD on auth (#76): the RED commit lists the three failing behaviours, then GREEN, then
  REFACTOR. Its tests pin down open-redirect edge cases such as `//host` and `/\host` before any
  UI existed.
- Security gates landed **before** features, so every later PR was checked from its first
  commit.
- Small PRs (one issue each) merged without conflicts.

**Didn't go well**
- Merging #99 with `--delete-branch` deleted the base branch of the stacked PR #100 and closed
  it. We recovered by re-pushing the branch, reopening #100 and retargeting it to `main`.
- Repository ownership became a single point of failure once the owner was offline.
- The macOS CI runners kept queueing and getting cancelled. That is noise, not failures, but it
  makes the checks page look red.

**Actions for sprint 2**
1. Retarget stacked PRs to `main` before merging; never `--delete-branch` on a base branch.
2. Work in the fork for anything that needs secrets or deploys.
3. Treat cancelled macOS jobs with no steps as infrastructure; Ubuntu is the signal.

### Uryaswi
*(Left for Uryaswi: she was unreachable from that point until after the deadline.)*
