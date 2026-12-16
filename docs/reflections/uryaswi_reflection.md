# Project 3 Reflection: Uryaswi

## 1. What I contributed

Project 3 turned my offline `carto` CLI into Cartographer Web, a shared team dashboard. The pure Python core I built in HW4 and HW5 is what the web app ports: hotspots (F2), change coupling (F3) with strict TDD, and knowledge risk F4 AC1–AC2. For P3 itself, my contributions were:

- **Planning.** I turned the web PRD into 48 GitHub issues (#27–#74), one per acceptance criterion, grouped into a milestone per feature, each with its own Definition of Done.
- **Process.** I upgraded `/tdd-criterion` to v3 so it covers the web stack (Vitest, ESLint, tsc), makes edge cases and fast-check properties part of RED, and drops the compound shell logging that my permission rules kept blocking.
- **Review.** I wrote C.L.E.A.R. reviews of Grace's six foundation PRs (#99–#104), covering the scaffold, auth, web CI, npm audit, Gitleaks and CodeQL.
- **Production safety.** I added a smoke test that runs the read-only Playwright specs against the live Vercel site after each deploy, on every push to `main`, and hourly. It opens an issue if production breaks.

Grace built most of the web features: export, parsing, the TS ports, roles, the dashboard, and the Claude explanation. I'm being honest about that split below.

## 2. What helped

**A PRD written as testable criteria.** Because every requirement had numbered criteria, an issue tracker could be generated straight from it. A reviewer could also check a PR against a specific criterion instead of judging it by feel. The same habit from F3 carried over: if a criterion can't be written as a test, it isn't finished being specified.

**Reviewing by running the code, not reading the description.** Every review used a fresh `git worktree`, ran `npm ci` and all the checks, and checked out the RED commit to prove it actually failed. This found things the PR descriptions didn't mention:
- #99's `npm run typecheck` failed on a fresh clone, because `LayoutProps` only exists after `next typegen`.
- #100's RED commit really did fail 24 of 34 tests, so the TDD claim held up.

**A separate security-reviewer agent, plus verifying what it said.** The agent flagged risks, and I reproduced them before posting:
- `safeCallbackUrl` accepted `/\t/evil.com`. `new URL()` strips the tab, giving `https://evil.com/`. It's only safe because Auth.js adds a second check.
- The CodeQL SARIF gate exits 0 when there are no result files or the threshold isn't a number.

I also rejected some of the agent's line numbers, because they pointed into the diff file, not the source. Treating the agent's report as a lead to verify, not a verdict, was the right call.

**Permission rules as hard guardrails.** The `git push`, `rm -rf`, `curl` and `.env` deny rules stopped several actions, and stopping was the right outcome each time. The cost was real but acceptable: I couldn't verify `web/.env.example`, so I said that in every review instead of guessing.

## 3. What could have been done better

**Coordination, above all.** On the same day Grace opened #99, I scaffolded `web/` locally. Two people did the same work, and my local `main` ended up 5 commits ahead and 86 behind. We also had two sets of issues (#27–#74 and #75–#98) and two versions of the web PRD. A 15-minute kickoff deciding who owns the scaffold and the issue tracker would have prevented all three.

**Review after merge isn't review.** All six foundation PRs were merged within about two minutes, with no reviews. The repo owner wasn't available, and the deadline didn't move. My reviews still found real issues, but they became follow-ups instead of fixes. `main` had no branch protection, and the one ruleset that existed was disabled. Protecting `main` with required checks and one approval on day one is what makes the writer/reviewer pattern real.

**Issue hygiene.** Features landed without `Closes #N`, so on the last day about 70 issues were still open, including work that was clearly done. In this state the board can't tell anyone what's left.

**My own share of the feature code.** F4 AC3–AC5 (#24–#26) only reached a PR (#111) on the last day, and I have no feature commits on `main` during P3. Planning, reviewing and guarding production are real engineering work, but they don't replace building a feature end to end. Next time I'd take one vertical slice early, for example W6 compare, and ship it before doing the meta work.

**Production checks too late.** Until the smoke test, CI only tested a local build. Vercel also isn't connected to GitHub deployments, so a broken deploy would have gone unnoticed. Testing the live site belongs in the first deployment PR, not the last.

## 4. What I'm taking forward

1. Agree on ownership and protect the main branch before writing any code.
2. Verify every AI or agent claim by reproducing it.
3. Link every PR to the issue it closes.
4. Make sure something keeps checking production, not only the build.
